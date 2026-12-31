import { createAdminClient } from "@/lib/supabase/server";

export type Festival = {
  id: string;
  slug: string;
  name: string;
  nameNepali: string | null;
  festivalType: string;
  season: string;
  isJatra: boolean;
  isKathmanduValley: boolean;
  importanceRank: number;
  startDate: string | null;
  endDate: string | null;
  lunarCalendar: string | null;
  year: number;
  primaryRegion: string | null;
  cities: string[];
  bestViewingSpots: any[];
  tagline: string | null;
  description: string | null;
  fullStory: string | null;
  culturalNotes: string | null;
  rituals: any[];
  touristIntents: string[];
  bestFor: string[];
  etiquetteDos: string[];
  etiquetteDonts: string[];
  associatedFoods: any[];
  coverImageUrl: string | null;
  galleryUrls: string[];
  relatedDestinationSlugs: string[];
  relatedTrekSlugs: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  faqs: any[];
  updatedAt?: string | null;
};

function transformRow(row: any): Festival {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameNepali: row.name_nepali,
    festivalType: row.festival_type,
    season: row.season,
    isJatra: row.is_jatra,
    isKathmanduValley: row.is_kathmandu_valley,
    importanceRank: row.importance_rank,
    startDate: row.start_date,
    endDate: row.end_date,
    lunarCalendar: row.lunar_calendar,
    year: row.year,
    primaryRegion: row.primary_region,
    cities: row.cities ?? [],
    bestViewingSpots: row.best_viewing_spots ?? [],
    tagline: row.tagline,
    description: row.description,
    fullStory: row.full_story,
    culturalNotes: row.cultural_notes,
    rituals: row.rituals ?? [],
    touristIntents: row.tourist_intents ?? [],
    bestFor: row.best_for ?? [],
    etiquetteDos: row.etiquette_dos ?? [],
    etiquetteDonts: row.etiquette_donts ?? [],
    associatedFoods: row.associated_foods ?? [],
    coverImageUrl: row.cover_image_url,
    galleryUrls: row.gallery_urls ?? [],
    relatedDestinationSlugs: row.related_destination_slugs ?? [],
    relatedTrekSlugs: row.related_trek_slugs ?? [],
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    faqs: row.faqs ?? [],
    updatedAt: row.updated_at ?? null,
  };
}

export async function getAllFestivals(): Promise<Festival[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("festivals")
    .select("*")
    .eq("is_published", true)
    .order("start_date");
  if (error || !data) return [];
  return data.map(transformRow);
}

export async function getFestivalsBySeason(season: string): Promise<Festival[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("festivals")
    .select("*")
    .eq("is_published", true)
    .eq("season", season)
    .order("start_date");
  return (data ?? []).map(transformRow);
}

export async function getKathmanduValleyFestivals(): Promise<Festival[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("festivals")
    .select("*")
    .eq("is_published", true)
    .eq("is_kathmandu_valley", true)
    .order("start_date");
  return (data ?? []).map(transformRow);
}

export async function getFestivalBySlug(slug: string): Promise<Festival | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("festivals")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();
  return data ? transformRow(data) : null;
}

export async function getFestivalSlugs(): Promise<string[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("festivals")
    .select("slug")
    .eq("is_published", true);
  return (data ?? []).map((r: any) => r.slug);
}

export async function getUpcomingFestivals(limit = 6): Promise<Festival[]> {
  const supabase = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from("festivals")
    .select("*")
    .eq("is_published", true)
    .gte("start_date", today)
    .order("start_date")
    .limit(limit);
  return (data ?? []).map(transformRow);
}

// ─── LIVE STATUS HELPERS ───────────────────────────────

export type FestivalStatus = {
  state: "live" | "starting_soon" | "upcoming" | "ended_recently" | "past";
  daysUntilStart?: number;
  daysUntilEnd?: number;
  daysSinceEnded?: number;
};

/** Compute live status for a festival based on today's date */
export function getFestivalStatus(f: Pick<Festival, "startDate" | "endDate">, today: Date = new Date()): FestivalStatus {
  const todayDate = new Date(today.toISOString().slice(0, 10));

  if (!f.startDate) return { state: "past" };
  const start = new Date(f.startDate);
  const end = f.endDate ? new Date(f.endDate) : start;

  const dayMs = 1000 * 60 * 60 * 24;
  const daysUntilStart = Math.round((start.getTime() - todayDate.getTime()) / dayMs);
  const daysUntilEnd = Math.round((end.getTime() - todayDate.getTime()) / dayMs);

  if (todayDate >= start && todayDate <= end) {
    return { state: "live", daysUntilEnd };
  }
  if (daysUntilStart > 0 && daysUntilStart <= 7) {
    return { state: "starting_soon", daysUntilStart };
  }
  if (daysUntilStart > 7 && daysUntilStart <= 30) {
    return { state: "upcoming", daysUntilStart };
  }
  if (daysUntilStart < 0 && daysUntilEnd < 0) {
    const daysSinceEnded = Math.abs(daysUntilEnd);
    if (daysSinceEnded <= 7) return { state: "ended_recently", daysSinceEnded };
  }
  return { state: "past" };
}

/** Festivals currently happening (start_date <= today AND end_date >= today) */
export async function getCurrentFestivals(): Promise<Festival[]> {
  const supabase = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from("festivals")
    .select("*")
    .eq("is_published", true)
    .lte("start_date", today)
    .gte("end_date", today)
    .order("importance_rank", { ascending: true, nullsFirst: false });
  return (data ?? []).map(transformRow);
}

/** Festivals happening now OR starting within `days` days */
export async function getFestivalsThisWeek(days: number = 7): Promise<Festival[]> {
  const supabase = createAdminClient();
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const future = new Date(today);
  future.setDate(future.getDate() + days);
  const futureStr = future.toISOString().slice(0, 10);

  // Either: end_date >= today (still running) OR start_date between today and future (starting soon)
  const { data } = await supabase
    .from("festivals")
    .select("*")
    .eq("is_published", true)
    .or(`and(start_date.lte.${todayStr},end_date.gte.${todayStr}),and(start_date.gte.${todayStr},start_date.lte.${futureStr})`)
    .order("start_date");
  return (data ?? []).map(transformRow);
}

