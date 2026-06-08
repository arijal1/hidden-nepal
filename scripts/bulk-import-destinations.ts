#!/usr/bin/env tsx
/**
 * Bulk import curated must-have Nepal destinations.
 *
 * For each item:
 *   1. Check if already exists in `destinations` (by slug or name) — skip if so
 *   2. Fetch Wikipedia summary for coords + description + image
 *   3. Resolve province from coords
 *   4. Insert into destinations as published draft
 *   5. Queue AI content enrichment (description, highlights, SEO)
 *
 * Run from /home/rpi/hidden-nepal:
 *   pnpm tsx scripts/bulk-import-destinations.ts
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { join } from "path";

// Load env from apps/web/.env.local
import * as dotenv from "dotenv";
dotenv.config({ path: join(__dirname, "..", "apps/web/.env.local") });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("Missing Supabase env vars. Check apps/web/.env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

type Item = { name: string; wikipedia: string; category: string };

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Province bounding boxes (mirror of lib/discovery/province-resolver.ts)
const PROVINCE_BOXES = [
  { name: "Karnali", minLat: 28.5, maxLat: 30.5, minLng: 81.0, maxLng: 83.5 },
  { name: "Sudurpashchim", minLat: 28.0, maxLat: 30.6, minLng: 79.8, maxLng: 81.5 },
  { name: "Gandaki", minLat: 27.4, maxLat: 29.4, minLng: 82.9, maxLng: 85.2 },
  { name: "Bagmati", minLat: 27.0, maxLat: 28.5, minLng: 84.5, maxLng: 86.3 },
  { name: "Koshi", minLat: 26.4, maxLat: 28.3, minLng: 86.0, maxLng: 88.3 },
  { name: "Madhesh", minLat: 26.3, maxLat: 27.4, minLng: 84.6, maxLng: 87.3 },
  { name: "Lumbini", minLat: 27.0, maxLat: 28.5, minLng: 81.3, maxLng: 84.6 },
];

function resolveProvince(lat: number, lng: number): string {
  for (const box of PROVINCE_BOXES) {
    if (lat >= box.minLat && lat <= box.maxLat && lng >= box.minLng && lng <= box.maxLng) {
      return box.name;
    }
  }
  return "Bagmati";
}

const CATEGORY_MAP: Record<string, string> = {
  peak: "peak",
  lake: "lake",
  cultural: "cultural",
  park: "park",
  viewpoint: "viewpoint",
  waterfall: "waterfall",
  city: "city",
  town: "town",
  village: "village",
  cave: "cave",
  hidden_gem: "hidden_gem",
  monastery: "cultural",
  temple: "cultural",
  heritage: "cultural",
};

async function fetchWikipedia(title: string): Promise<{
  extract?: string;
  thumbnail?: string;
  coordinates?: { lat: number; lon: number };
  description?: string;
} | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "HideoutNepal/1.0" } });
    if (!r.ok) return null;
    const data = await r.json();
    return {
      extract: data.extract,
      thumbnail: data.thumbnail?.source ?? data.originalimage?.source,
      coordinates: data.coordinates,
      description: data.description,
    };
  } catch {
    return null;
  }
}

async function fetchWikipediaPhotos(title: string, max: number = 5): Promise<string[]> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=images&titles=${encodeURIComponent(title)}&format=json&imlimit=20&origin=*`;
    const r = await fetch(url, { headers: { "User-Agent": "HideoutNepal/1.0" } });
    if (!r.ok) return [];
    const data = await r.json();
    const pages = data.query?.pages ?? {};
    const firstPage = Object.values(pages)[0] as any;
    const images = (firstPage?.images ?? [])
      .map((img: any) => img.title)
      .filter((t: string) => /\.(jpg|jpeg|png|webp)$/i.test(t))
      .filter((t: string) => !t.toLowerCase().includes("commons-logo") && !t.toLowerCase().includes("symbol"))
      .slice(0, max);

    const urls: string[] = [];
    for (const imgTitle of images) {
      const imgUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(imgTitle)}&prop=imageinfo&iiprop=url&format=json&origin=*`;
      const ir = await fetch(imgUrl, { headers: { "User-Agent": "HideoutNepal/1.0" } });
      if (ir.ok) {
        const idata = await ir.json();
        const pgs = idata.query?.pages ?? {};
        const p = Object.values(pgs)[0] as any;
        const u = p?.imageinfo?.[0]?.url;
        if (u) urls.push(u);
      }
      await new Promise(r => setTimeout(r, 200)); // rate limit
    }
    return urls;
  } catch {
    return [];
  }
}

async function importOne(item: Item, idx: number, total: number): Promise<{ status: string; reason?: string }> {
  const log = (msg: string) => console.log(`[${idx + 1}/${total}] ${item.name}: ${msg}`);
  const slug = slugify(item.name);

  // 1. Dedupe check
  const { data: existing } = await supabase
    .from("destinations")
    .select("id, name, slug")
    .or(`slug.eq.${slug},name.ilike.${item.name.replace(/'/g, "")}`)
    .limit(1);
  if (existing && existing.length > 0) {
    log(`⏭  Already exists (${existing[0].slug})`);
    return { status: "skipped", reason: "duplicate" };
  }

  // 2. Wikipedia lookup
  const wiki = await fetchWikipedia(item.wikipedia);
  if (!wiki) {
    log(`✗ No Wikipedia data`);
    return { status: "failed", reason: "no-wiki" };
  }
  if (!wiki.coordinates) {
    log(`✗ No coordinates in Wikipedia`);
    return { status: "failed", reason: "no-coords" };
  }

  // 3. Province
  const province = resolveProvince(wiki.coordinates.lat, wiki.coordinates.lon);

  // 4. Photos
  const photos = await fetchWikipediaPhotos(item.wikipedia, 5);
  const coverImage = wiki.thumbnail || photos[0] || null;
  const gallery = photos.slice(coverImage === photos[0] ? 1 : 0);

  // 5. Insert
  const { data: inserted, error } = await supabase
    .from("destinations")
    .insert({
      slug,
      name: item.name,
      tagline: wiki.description ?? null,
      description: wiki.extract ?? null,
      province,
      category: CATEGORY_MAP[item.category] ?? "cultural",
      coordinates: `POINT(${wiki.coordinates.lon} ${wiki.coordinates.lat})`,
      cover_image_url: coverImage,
      gallery_urls: gallery,
      is_published: false, // draft — admin reviews + enriches
      source: { wikipedia: item.wikipedia, imported_by: "bulk-import-script" },
    })
    .select("id, slug")
    .single();

  if (error) {
    log(`✗ Insert failed: ${error.message}`);
    return { status: "failed", reason: error.message };
  }

  log(`✓ Created (${province}, ${photos.length} photos)`);
  return { status: "imported" };
}

async function main() {
  const listPath = join(__dirname, "must-have-destinations.json");
  const items: Item[] = JSON.parse(readFileSync(listPath, "utf-8"));
  console.log(`\n🚀 Importing ${items.length} curated destinations\n`);

  const results = { imported: 0, skipped: 0, failed: 0 };
  for (let i = 0; i < items.length; i++) {
    try {
      const r = await importOne(items[i], i, items.length);
      results[r.status as keyof typeof results]++;
    } catch (e: any) {
      console.log(`[${i + 1}/${items.length}] ${items[i].name}: ✗ Exception ${e.message}`);
      results.failed++;
    }
    await new Promise(r => setTimeout(r, 500)); // courteous rate limit
  }

  console.log(`\n=== Done ===`);
  console.log(`✓ Imported: ${results.imported}`);
  console.log(`⏭  Skipped (dupes): ${results.skipped}`);
  console.log(`✗ Failed: ${results.failed}`);
  console.log(`\nNew imports are DRAFTS. Visit /admin/destinations → review & publish.\n`);
}

main().catch(console.error);
