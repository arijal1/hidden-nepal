import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { parseGeo } from "@/lib/map/coords";
import { FESTIVAL_GROUPS } from "@/lib/map/themes";
import type { ThemedMapView, ThemedPoint } from "@/components/map/ThemedMap";

export const NEPAL_BOUNDS: [[number, number], [number, number]] = [
  [80.0, 26.3],
  [88.3, 30.5],
];

// Covers Kirtipur (west) through Bhaktapur (east) and Patan (south) through Boudhanath/Kathmandu (north).
export const KATHMANDU_VALLEY_BOUNDS: [[number, number], [number, number]] = [
  [85.22, 27.62],
  [85.48, 27.78],
];

export const FESTIVAL_MAP_VIEWS: ThemedMapView[] = [
  { key: "nepal", label: "All Nepal", bounds: NEPAL_BOUNDS },
  { key: "valley", label: "Kathmandu Valley", bounds: KATHMANDU_VALLEY_BOUNDS, filterToBounds: true },
];

// Verified city/shrine coordinates shared between festival maps and Booking.com hotel searches.
export const FESTIVAL_CITY_COORDS: Record<string, { lat: number; lng: number; name: string }> = {
  Kathmandu: { lat: 27.7172, lng: 85.3240, name: "Kathmandu" },
  Patan: { lat: 27.6726, lng: 85.3239, name: "Patan" },
  Lalitpur: { lat: 27.6710, lng: 85.3250, name: "Lalitpur" },
  Bhaktapur: { lat: 27.6710, lng: 85.4298, name: "Bhaktapur" },
  Kirtipur: { lat: 27.6786, lng: 85.2773, name: "Kirtipur" },
  Pokhara: { lat: 28.2096, lng: 83.9856, name: "Pokhara" },
  Lumbini: { lat: 27.4833, lng: 83.2761, name: "Lumbini" },
  Boudhanath: { lat: 27.7215, lng: 85.3618, name: "Boudhanath" },
  Pashupatinath: { lat: 27.7106, lng: 85.3486, name: "Pashupatinath" },
  Janakpurdham: { lat: 26.7288, lng: 85.9266, name: "Janakpurdham" },
  Janakpur: { lat: 26.7288, lng: 85.9266, name: "Janakpur" },
  Gosaikunda: { lat: 28.0833, lng: 85.4167, name: "Gosaikunda" },
  Namche: { lat: 27.8047, lng: 86.7099, name: "Namche Bazaar" },
  Tengboche: { lat: 27.8367, lng: 86.7647, name: "Tengboche" },
  Devghat: { lat: 27.7000, lng: 84.4333, name: "Devghat" },
};

const GENERIC_SLUGS = new Set(["kathmandu", "kathmandu-valley"]);

// Key Valley heritage destinations fetched alongside related_destination_slugs so Valley
// festivals resolve to their real shrine/city instead of piling onto central Kathmandu.
const VALLEY_DEST_SLUGS = [
  "kathmandu-durbar-square",
  "patan-durbar-square",
  "bhaktapur-durbar-square",
  "pashupatinath-temple",
  "boudhanath",
  "swayambhunath",
  "changu-narayan-temple",
  "kirtipur",
  "patan",
  "bhaktapur",
];

// Pattern -> preferred destination slugs (in priority order) -> fallback FESTIVAL_CITY_COORDS key.
const SPECIFIC_SITE_RULES: Array<{
  pattern: RegExp;
  destSlugs: string[];
  cityKey?: keyof typeof FESTIVAL_CITY_COORDS;
}> = [
  { pattern: /\b(kirtipur|bagh\s*bhairab)\b/i, destSlugs: ["kirtipur"], cityKey: "Kirtipur" },
  { pattern: /\bpashupatinath\b/i, destSlugs: ["pashupatinath-temple"], cityKey: "Pashupatinath" },
  { pattern: /\bboudha(?:nath)?\b/i, destSlugs: ["boudhanath"], cityKey: "Boudhanath" },
  { pattern: /\bswayambhu(?:nath)?\b/i, destSlugs: ["swayambhunath"] },
  { pattern: /\bchangu\s*narayan\b/i, destSlugs: ["changu-narayan-temple"] },
  { pattern: /\bbhaktapur\b/i, destSlugs: ["bhaktapur-durbar-square", "bhaktapur"], cityKey: "Bhaktapur" },
  { pattern: /\b(patan|lalitpur|machhindranath.*patan)\b/i, destSlugs: ["patan-durbar-square", "patan"], cityKey: "Patan" },
  { pattern: /\b(kathmandu\s*durbar|basantapur|hanuman\s*dhoka|hanumandhoka|kumari\s*ghar|indra\s*jatra)\b/i, destSlugs: ["kathmandu-durbar-square"] },
  { pattern: /\bjanakpur(?:dham)?\b/i, destSlugs: ["janakpurdham"], cityKey: "Janakpurdham" },
  { pattern: /\bgosaikunda\b/i, destSlugs: ["gosaikunda"], cityKey: "Gosaikunda" },
  { pattern: /\btengboche\b/i, destSlugs: ["tengboche-monastery", "tengboche"], cityKey: "Tengboche" },
  { pattern: /\bnamche\b/i, destSlugs: ["namche-bazaar", "namche"], cityKey: "Namche" },
  { pattern: /\blumbini\b/i, destSlugs: ["lumbini"], cityKey: "Lumbini" },
  { pattern: /\bpokhara\b/i, destSlugs: ["pokhara"], cityKey: "Pokhara" },
  { pattern: /\bdevghat\b/i, destSlugs: ["devghat"], cityKey: "Devghat" },
];

export interface FestivalPlace {
  slug: string;
  name: string;
  type: string;
  season: string;
  place: string;
  lng: number;
  lat: number;
  isKathmanduValley: boolean;
}

function extractSpotText(spots: unknown): string[] {
  if (!Array.isArray(spots)) return [];
  const texts: string[] = [];
  for (const s of spots) {
    if (typeof s === "string") texts.push(s);
    else if (s && typeof s === "object") {
      const obj = s as Record<string, unknown>;
      for (const k of ["name", "location", "place", "city"]) {
        if (typeof obj[k] === "string") texts.push(obj[k] as string);
      }
    }
  }
  return texts;
}

// Where each festival happens: prefers specific destination/venue coordinates over generic "kathmandu".
export const getFestivalPlaces = unstable_cache(
  async (): Promise<{ out: FestivalPlace[]; nationwide: number }> => {
    const supabase = await createPublicClient();
    const { data: fests } = await supabase
      .from("festivals")
      .select("slug,name,primary_region,cities,best_viewing_spots,festival_type,season,is_kathmandu_valley,related_destination_slugs")
      .eq("is_published", true);

    const slugSet = new Set<string>(VALLEY_DEST_SLUGS);
    for (const f of (fests ?? []) as any[]) {
      for (const s of f.related_destination_slugs ?? []) {
        if (typeof s === "string" && s) slugSet.add(s);
      }
    }

    const slugs = Array.from(slugSet);
    const { data: dests } = slugs.length
      ? await supabase.from("destinations").select("slug,name,coordinates").in("slug", slugs)
      : { data: [] as any[] };

    const at = new Map<string, { name: string; c: { lng: number; lat: number } | null }>(
      (dests ?? []).map((d: any) => [d.slug, { name: d.name, c: parseGeo(d.coordinates) }])
    );

    const out: FestivalPlace[] = [];
    let nationwide = 0;

    for (const f of (fests ?? []) as any[]) {
      if (/nationwide/i.test(f.primary_region ?? "")) {
        nationwide++;
        continue;
      }

      const relSlugs: string[] = Array.isArray(f.related_destination_slugs) ? f.related_destination_slugs : [];
      const cities: string[] = Array.isArray(f.cities) ? f.cities : [];
      const spotTexts = extractSpotText(f.best_viewing_spots);

      let resolved: { name: string; lng: number; lat: number } | null = null;

      // 1. Prefer a specific (non-generic-Kathmandu) related destination with coordinates in DB.
      for (const slug of relSlugs) {
        if (GENERIC_SLUGS.has(slug)) continue;
        const hit = at.get(slug);
        if (hit?.c) {
          resolved = { name: hit.name, lng: hit.c.lng, lat: hit.c.lat };
          break;
        }
      }

      // 2. Otherwise match cities, viewing spots, primary_region, or festival name against specific sites/cities.
      if (!resolved) {
        const candidates = [...cities, ...spotTexts, f.primary_region ?? "", f.name ?? ""].filter(Boolean);
        for (const text of candidates) {
          for (const rule of SPECIFIC_SITE_RULES) {
            if (!rule.pattern.test(text)) continue;
            for (const slug of rule.destSlugs) {
              const hit = at.get(slug);
              if (hit?.c) {
                resolved = { name: hit.name, lng: hit.c.lng, lat: hit.c.lat };
                break;
              }
            }
            if (!resolved && rule.cityKey) {
              const c = FESTIVAL_CITY_COORDS[rule.cityKey];
              resolved = { name: c.name, lng: c.lng, lat: c.lat };
            }
            if (resolved) break;
          }
          if (resolved) break;
        }
      }

      // 3. Fallback to first related destination (e.g. generic "kathmandu") or Kathmandu centroid for KV festivals.
      if (!resolved) {
        for (const slug of relSlugs) {
          const hit = at.get(slug);
          if (hit?.c) {
            resolved = { name: hit.name, lng: hit.c.lng, lat: hit.c.lat };
            break;
          }
        }
      }
      if (!resolved && (f.is_kathmandu_valley || cities.some((c) => /kathmandu/i.test(c)) || /kathmandu/i.test(f.primary_region ?? ""))) {
        const ktm = FESTIVAL_CITY_COORDS.Kathmandu;
        resolved = { name: ktm.name, lng: ktm.lng, lat: ktm.lat };
      }

      if (!resolved) continue;

      out.push({
        slug: f.slug,
        name: f.name,
        type: f.festival_type,
        season: f.season,
        place: resolved.name,
        lng: resolved.lng,
        lat: resolved.lat,
        isKathmanduValley: Boolean(f.is_kathmandu_valley),
      });
    }

    return { out, nationwide };
  },
  ["festival-places-v2"],
  { revalidate: 3600, tags: ["festivals", "destinations"] }
);

export function toFestivalMapPoints(places: FestivalPlace[]): ThemedPoint[] {
  const cap = (x: string) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : "");
  return places
    .filter((p) => FESTIVAL_GROUPS.some((g) => g.key === p.type))
    .map((p) => ({
      lng: p.lng,
      lat: p.lat,
      item: {
        id: p.slug,
        label: p.name,
        sub: `${p.place} · ${cap(p.season)}`,
        href: `/festivals/${p.slug}`,
        group: p.type,
        glyph: FESTIVAL_GROUPS.find((g) => g.key === p.type)!.glyph,
      },
    }));
}
