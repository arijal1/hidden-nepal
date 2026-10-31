// Cached snapshot of published site content, searched locally (no AI calls).
import { createAdminClient } from "@/lib/supabase/server";

export type Entry = {
  type: "destinations" | "treks" | "adventures" | "festivals";
  slug: string;
  name: string;
  tagline: string;
  description: string;
  province: string;
  category: string;
  difficulty: string;
  season: string;
  days: number | null;
  elevation: number | null;
};

let cache: { entries: Entry[]; at: number } | null = null;
const TTL_MS = 10 * 60 * 1000;
const s = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

export async function getEntries(): Promise<Entry[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.entries;
  const db = createAdminClient();
  const [d, t, a, f] = await Promise.all([
    db.from("destinations").select("slug,name,tagline,description,province,category,best_season").eq("is_published", true).limit(300),
    db.from("treks").select("slug,name,description,difficulty,duration_days,max_elevation_m,best_season").eq("is_published", true).limit(100),
    db.from("adventures").select("slug,name,tagline,description,province,difficulty,best_season").eq("is_published", true).limit(100),
    db.from("festivals").select("slug,name,tagline,description").eq("is_published", true).limit(100),
  ]);
  const base = { tagline: "", description: "", province: "", category: "", difficulty: "", season: "", days: null, elevation: null };
  const entries: Entry[] = [
    ...(d.data ?? []).map((r: any) => ({ ...base, type: "destinations" as const, slug: r.slug, name: s(r.name), tagline: s(r.tagline), description: s(r.description), province: s(r.province), category: s(r.category), season: s(r.best_season) })),
    ...(t.data ?? []).map((r: any) => ({ ...base, type: "treks" as const, slug: r.slug, name: s(r.name), description: s(r.description), difficulty: s(r.difficulty), season: s(r.best_season), days: r.duration_days ?? null, elevation: r.max_elevation_m ?? null })),
    ...(a.data ?? []).map((r: any) => ({ ...base, type: "adventures" as const, slug: r.slug, name: s(r.name), tagline: s(r.tagline), description: s(r.description), province: s(r.province), difficulty: s(r.difficulty), season: s(r.best_season) })),
    ...(f.data ?? []).map((r: any) => ({ ...base, type: "festivals" as const, slug: r.slug, name: s(r.name), tagline: s(r.tagline), description: s(r.description) })),
  ];
  cache = { entries, at: Date.now() };
  return entries;
}
