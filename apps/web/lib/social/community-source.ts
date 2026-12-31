// Shared Supabase loader for community post generation and multi-entity fact-checking.
import { createAdminClient } from "@/lib/supabase/server";
import type { CommunityEntityType } from "@/lib/social/community-series";
import type { CommunitySource } from "@/lib/social/community-post";

export interface LoadedCommunityEntity {
  id: string;
  source: CommunitySource;
}

export async function loadCommunityEntity(
  entityType: CommunityEntityType,
  slug: string
): Promise<LoadedCommunityEntity | null> {
  const db = createAdminClient();

  if (entityType === "destination") {
    const { data } = await db
      .from("destinations")
      .select("id,slug,name,tagline,description,province,category,elevation_m,best_season,highlights,warnings")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!data) return null;
    const extraFacts: string[] = [];
    if (data.category) extraFacts.push(`Category: ${data.category}`);
    if (data.elevation_m) extraFacts.push(`Elevation: ${data.elevation_m}m`);
    if (Array.isArray(data.highlights) && data.highlights.length) {
      extraFacts.push(`Highlights: ${data.highlights.slice(0, 6).join("; ")}`);
    }
    if (Array.isArray(data.warnings) && data.warnings.length) {
      extraFacts.push(`Practical warnings: ${data.warnings.slice(0, 4).join("; ")}`);
    }
    return {
      id: data.id,
      source: {
        entityType,
        slug: data.slug,
        name: data.name,
        province: data.province,
        tagline: data.tagline,
        description: data.description,
        bestSeason: Array.isArray(data.best_season) ? data.best_season : null,
        extraFacts,
      },
    };
  }

  if (entityType === "trek") {
    const { data } = await db
      .from("treks")
      .select("id,slug,name,description,difficulty,duration_days,max_elevation_m,distance_km,start_point,end_point,permit_required,permit_info,best_season,highlights")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!data) return null;
    const extraFacts: string[] = [];
    if (data.duration_days) extraFacts.push(`Duration: ${data.duration_days} days`);
    if (data.difficulty) extraFacts.push(`Difficulty: ${data.difficulty}`);
    if (data.max_elevation_m) extraFacts.push(`Max elevation: ${data.max_elevation_m}m`);
    if (data.distance_km) extraFacts.push(`Distance: ${data.distance_km}km`);
    if (data.start_point) extraFacts.push(`Start point: ${data.start_point}`);
    if (data.end_point) extraFacts.push(`End point: ${data.end_point}`);
    if (typeof data.permit_required === "boolean") {
      extraFacts.push(`Permit required: ${data.permit_required ? "yes" : "no"}`);
    }
    if (data.permit_info) extraFacts.push(`Permit info: ${data.permit_info}`);
    if (Array.isArray(data.highlights) && data.highlights.length) {
      extraFacts.push(`Highlights: ${data.highlights.slice(0, 6).join("; ")}`);
    }
    return {
      id: data.id,
      source: {
        entityType,
        slug: data.slug,
        name: data.name,
        description: data.description,
        bestSeason: Array.isArray(data.best_season) ? data.best_season : null,
        extraFacts,
      },
    };
  }

  if (entityType === "festival") {
    const { data } = await db
      .from("festivals")
      .select("id,slug,name,name_nepali,festival_type,season,start_date,end_date,primary_region,cities,tagline,description,cultural_notes,etiquette_dos,etiquette_donts")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!data) return null;
    const extraFacts: string[] = [];
    if (data.name_nepali) extraFacts.push(`Nepali name: ${data.name_nepali}`);
    if (data.festival_type) extraFacts.push(`Tradition: ${data.festival_type}`);
    if (data.season) extraFacts.push(`Season: ${data.season}`);
    if (data.start_date) {
      extraFacts.push(`Dates: ${data.end_date && data.end_date !== data.start_date ? `${data.start_date} to ${data.end_date}` : data.start_date}`);
    }
    if (Array.isArray(data.cities) && data.cities.length) {
      extraFacts.push(`Main places: ${data.cities.join(", ")}`);
    }
    if (Array.isArray(data.etiquette_dos) && data.etiquette_dos.length) {
      extraFacts.push(`Etiquette do's: ${data.etiquette_dos.slice(0, 4).join("; ")}`);
    }
    if (Array.isArray(data.etiquette_donts) && data.etiquette_donts.length) {
      extraFacts.push(`Etiquette don'ts: ${data.etiquette_donts.slice(0, 4).join("; ")}`);
    }
    const combinedDesc = [data.description, data.cultural_notes].filter(Boolean).join("\n\n");
    return {
      id: data.id,
      source: {
        entityType,
        slug: data.slug,
        name: data.name,
        province: data.primary_region,
        tagline: data.tagline,
        description: combinedDesc || null,
        bestSeason: data.season ? [data.season] : null,
        extraFacts,
      },
    };
  }

  // adventure
  const { data } = await db
    .from("adventures")
    .select("id,slug,name,type,difficulty,location_name,province,duration_text,best_season,tagline,description,highlights,warnings")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!data) return null;
  const extraFacts: string[] = [];
  if (data.type) extraFacts.push(`Activity: ${data.type}`);
  if (data.location_name) extraFacts.push(`Location: ${data.location_name}`);
  if (data.difficulty) extraFacts.push(`Difficulty: ${data.difficulty}`);
  if (data.duration_text) extraFacts.push(`Duration: ${data.duration_text}`);
  if (Array.isArray(data.highlights) && data.highlights.length) {
    extraFacts.push(`Highlights: ${data.highlights.slice(0, 6).join("; ")}`);
  }
  if (Array.isArray(data.warnings) && data.warnings.length) {
    extraFacts.push(`Warnings: ${data.warnings.slice(0, 4).join("; ")}`);
  }
  return {
    id: data.id,
    source: {
      entityType,
      slug: data.slug,
      name: data.name,
      province: data.province,
      tagline: data.tagline,
      description: data.description,
      bestSeason: Array.isArray(data.best_season) ? data.best_season : null,
      extraFacts,
    },
  };
}
