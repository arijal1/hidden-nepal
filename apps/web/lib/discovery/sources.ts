// lib/discovery/sources.ts
// Four free data sources for discovering places in Nepal

const UA = "HideoutNepal/1.0 (https://hideoutnepal.com; hello@hideoutnepal.com)";

// ─── Shared result shape ──────────────────────────────
export type RawHit = {
  source: "osm_nominatim" | "osm_overpass" | "wikipedia" | "wikidata" | "mapbox";
  source_ids: Record<string, string>;
  name: string;
  name_alt?: string[];
  name_nepali?: string;
  category?: string;
  latitude?: number;
  longitude?: number;
  elevation_m?: number;
  description?: string;
  photos?: { url: string; source: string; caption?: string }[];
  wikipedia_title?: string;
  wikidata_qid?: string;
  raw: any;
};

// ─── 1. OSM Nominatim (fuzzy text search) ─────────────
export async function searchNominatim(query: string, limit = 8): Promise<RawHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&countrycodes=np&format=json&addressdetails=1&extratags=1&namedetails=1&limit=${limit}`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 3600 } });
    if (!r.ok) return [];
    const data = await r.json();
    return data.map((d: any) => ({
      source: "osm_nominatim" as const,
      source_ids: { osm_id: `${d.osm_type}_${d.osm_id}` },
      name: d.namedetails?.name ?? d.display_name?.split(",")[0] ?? "Unknown",
      name_alt: [d.namedetails?.["name:en"], d.namedetails?.alt_name].filter(Boolean),
      name_nepali: d.namedetails?.["name:ne"] ?? undefined,
      category: d.type || d.class,
      latitude: parseFloat(d.lat),
      longitude: parseFloat(d.lon),
      elevation_m: d.extratags?.ele ? parseInt(d.extratags.ele) : undefined,
      description: d.extratags?.description ?? d.display_name,
      wikipedia_title: d.extratags?.wikipedia?.replace(/^en:/, "") ?? undefined,
      wikidata_qid: d.extratags?.wikidata ?? undefined,
      raw: d,
    }));
  } catch (e) {
    console.error("[Nominatim]", e);
    return [];
  }
}

// ─── 2. Wikipedia (summary + thumbnail) ───────────────
export async function fetchWikipediaSummary(title: string): Promise<RawHit | null> {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const r = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 86400 } });
    if (!r.ok) return null;
    const d = await r.json();
    if (d.type !== "standard") return null;
    return {
      source: "wikipedia",
      source_ids: { wikipedia_title: d.title, wikidata_qid: d.wikibase_item },
      name: d.title,
      description: d.extract,
      latitude: d.coordinates?.lat,
      longitude: d.coordinates?.lon,
      photos: d.thumbnail?.source ? [{ url: d.originalimage?.source ?? d.thumbnail.source, source: "wikipedia" }] : [],
      wikipedia_title: d.title,
      wikidata_qid: d.wikibase_item,
      raw: d,
    };
  } catch (e) {
    console.error("[Wikipedia]", e);
    return null;
  }
}

export async function searchWikipedia(query: string, limit = 5): Promise<RawHit[]> {
  // Search article titles in Nepal context
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query + " Nepal")}&format=json&srlimit=${limit}&origin=*`;
  try {
    const r = await fetch(searchUrl, { headers: { "User-Agent": UA }, next: { revalidate: 3600 } });
    if (!r.ok) return [];
    const data = await r.json();
    const titles: string[] = (data.query?.search ?? []).map((s: any) => s.title);
    // Fetch summaries in parallel
    const summaries = await Promise.all(titles.map(t => fetchWikipediaSummary(t)));
    return summaries.filter((x): x is RawHit => x !== null);
  } catch (e) {
    console.error("[Wikipedia search]", e);
    return [];
  }
}

// ─── 3. Wikidata (structured facts) ───────────────────
export async function searchWikidata(query: string, limit = 5): Promise<RawHit[]> {
  const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(query)}&language=en&format=json&limit=${limit}&origin=*`;
  try {
    const r = await fetch(url, { next: { revalidate: 3600 } });
    if (!r.ok) return [];
    const data = await r.json();
    return (data.search ?? []).map((d: any) => ({
      source: "wikidata" as const,
      source_ids: { wikidata_qid: d.id },
      name: d.label ?? d.id,
      description: d.description,
      wikidata_qid: d.id,
      raw: d,
    }));
  } catch (e) {
    console.error("[Wikidata]", e);
    return [];
  }
}

// ─── 4. Mapbox Geocoding (cities, regions) ────────────
export async function searchMapbox(query: string, limit = 5): Promise<RawHit[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return [];
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${token}&country=np&limit=${limit}`;
  try {
    const r = await fetch(url, { next: { revalidate: 3600 } });
    if (!r.ok) return [];
    const data = await r.json();
    return (data.features ?? []).map((f: any) => ({
      source: "mapbox" as const,
      source_ids: { mapbox_id: f.id },
      name: f.text,
      category: f.place_type?.[0],
      latitude: f.center?.[1],
      longitude: f.center?.[0],
      description: f.place_name,
      raw: f,
    }));
  } catch (e) {
    console.error("[Mapbox]", e);
    return [];
  }
}
