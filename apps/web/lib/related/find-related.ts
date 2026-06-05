import { createAdminClient } from "@/lib/supabase/server";

export type RelatedItem = {
  type: "destination" | "trek" | "adventure" | "festival";
  id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  province?: string | null;
  coverImageUrl?: string | null;
  badge?: string | null;
};

/** Related destinations — same province first, then same category */
export async function getRelatedDestinations(currentId: string, opts: { province?: string | null; category?: string | null; limit?: number } = {}): Promise<RelatedItem[]> {
  const supabase = createAdminClient();
  const limit = opts.limit ?? 4;

  // Try same province first
  let { data: provinceMatches } = await supabase
    .from("destinations")
    .select("id, slug, name, tagline, province, category, cover_image_url")
    .eq("is_published", true)
    .neq("id", currentId)
    .eq("province", opts.province ?? "")
    .limit(limit);

  let items = provinceMatches ?? [];

  // Fill with same-category matches if not enough
  if (items.length < limit && opts.category) {
    const need = limit - items.length;
    const { data: catMatches } = await supabase
      .from("destinations")
      .select("id, slug, name, tagline, province, category, cover_image_url")
      .eq("is_published", true)
      .neq("id", currentId)
      .eq("category", opts.category)
      .not("id", "in", `(${items.map(i => `"${i.id}"`).join(",") || `"00000000-0000-0000-0000-000000000000"`})`)
      .limit(need);
    items = [...items, ...(catMatches ?? [])];
  }

  return items.slice(0, limit).map((d: any) => ({
    type: "destination" as const,
    id: d.id,
    slug: d.slug,
    name: d.name,
    tagline: d.tagline,
    province: d.province,
    coverImageUrl: d.cover_image_url,
    badge: d.category?.replace("_", " "),
  }));
}

/** Related treks — same difficulty band */
export async function getRelatedTreks(currentId: string, opts: { difficulty?: string | null; limit?: number } = {}): Promise<RelatedItem[]> {
  const supabase = createAdminClient();
  const limit = opts.limit ?? 4;

  let q = supabase
    .from("treks")
    .select("id, slug, name, difficulty, duration_days, max_elevation_m, cover_image_url")
    .eq("is_published", true)
    .neq("id", currentId)
    .limit(limit * 2);
  if (opts.difficulty) q = q.eq("difficulty", opts.difficulty);

  const { data } = await q;
  return (data ?? []).slice(0, limit).map((t: any) => ({
    type: "trek" as const,
    id: t.id,
    slug: t.slug,
    name: t.name,
    tagline: t.duration_days ? `${t.duration_days} days · ${t.max_elevation_m}m` : null,
    coverImageUrl: t.cover_image_url,
    badge: t.difficulty,
  }));
}

/** Related adventures — same type or province */
export async function getRelatedAdventures(currentId: string, opts: { type?: string | null; province?: string | null; limit?: number } = {}): Promise<RelatedItem[]> {
  const supabase = createAdminClient();
  const limit = opts.limit ?? 4;

  let { data: typeMatches } = await supabase
    .from("adventures")
    .select("id, slug, name, tagline, type, province, cover_image_url")
    .eq("is_published", true)
    .neq("id", currentId)
    .eq("type", opts.type ?? "")
    .limit(limit);

  let items = typeMatches ?? [];

  if (items.length < limit && opts.province) {
    const need = limit - items.length;
    const { data: provMatches } = await supabase
      .from("adventures")
      .select("id, slug, name, tagline, type, province, cover_image_url")
      .eq("is_published", true)
      .neq("id", currentId)
      .eq("province", opts.province)
      .not("id", "in", `(${items.map(i => `"${i.id}"`).join(",") || `"00000000-0000-0000-0000-000000000000"`})`)
      .limit(need);
    items = [...items, ...(provMatches ?? [])];
  }

  return items.slice(0, limit).map((a: any) => ({
    type: "adventure" as const,
    id: a.id,
    slug: a.slug,
    name: a.name,
    tagline: a.tagline,
    province: a.province,
    coverImageUrl: a.cover_image_url,
    badge: a.type?.replace("_", " "),
  }));
}

/** Related festivals — same season or type */
export async function getRelatedFestivals(currentId: string, opts: { season?: string | null; festivalType?: string | null; limit?: number } = {}): Promise<RelatedItem[]> {
  const supabase = createAdminClient();
  const limit = opts.limit ?? 4;

  let q = supabase
    .from("festivals")
    .select("id, slug, name, name_nepali, tagline, season, festival_type, cover_image_url")
    .eq("is_published", true)
    .neq("id", currentId);
  if (opts.season) q = q.eq("season", opts.season);
  q = q.limit(limit);

  const { data } = await q;
  return (data ?? []).slice(0, limit).map((f: any) => ({
    type: "festival" as const,
    id: f.id,
    slug: f.slug,
    name: f.name,
    tagline: f.tagline ?? f.name_nepali,
    coverImageUrl: f.cover_image_url,
    badge: f.festival_type,
  }));
}
