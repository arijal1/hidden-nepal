// lib/discovery/aggregator.ts
// Merge results from all sources, deduplicate, enrich, score
import { searchNominatim, searchWikipedia, searchWikidata, searchMapbox, fetchWikipediaSummary, type RawHit } from "./sources";

export type EnrichedHit = RawHit & {
  confidence_score: number;
  confidence_reasons: string[];
  has_wikipedia: boolean;
  has_wikidata: boolean;
  has_photos: boolean;
  source_count: number;
  merged_sources: string[];
};

// Run all searches in parallel
export async function multiSourceSearch(query: string): Promise<EnrichedHit[]> {
  const [nominatim, wikipedia, wikidata, mapbox] = await Promise.all([
    searchNominatim(query, 8),
    searchWikipedia(query, 5),
    searchWikidata(query, 5),
    searchMapbox(query, 5),
  ]);

  const allHits: RawHit[] = [...nominatim, ...wikipedia, ...wikidata, ...mapbox];

  // Deduplicate by Wikidata QID, OSM ID, then by name+coords proximity
  const deduped = deduplicate(allHits);

  // Enrich: for hits that have wikipedia_title but no description/photos, fetch Wikipedia summary
  const enriched = await Promise.all(
    deduped.map(async (hit) => {
      if (hit.wikipedia_title && (!hit.description || !hit.photos?.length)) {
        const wiki = await fetchWikipediaSummary(hit.wikipedia_title);
        if (wiki) {
          hit.description = hit.description || wiki.description;
          hit.photos = (hit.photos && hit.photos.length > 0) ? hit.photos : wiki.photos;
          hit.latitude = hit.latitude ?? wiki.latitude;
          hit.longitude = hit.longitude ?? wiki.longitude;
        }
      }
      return scoreHit(hit);
    })
  );

  // Sort by confidence
  enriched.sort((a, b) => b.confidence_score - a.confidence_score);
  return enriched;
}

// ─── Dedup ────────────────────────────────────────────
function deduplicate(hits: RawHit[]): RawHit[] {
  const groups = new Map<string, RawHit[]>();

  function keyOf(h: RawHit): string {
    if (h.wikidata_qid) return `wd:${h.wikidata_qid}`;
    if (h.source_ids.osm_id) return `osm:${h.source_ids.osm_id}`;
    if (h.latitude && h.longitude) {
      // Group by ~500m grid (0.005 deg ≈ 500m at this latitude)
      const lat = Math.round(h.latitude * 200) / 200;
      const lng = Math.round(h.longitude * 200) / 200;
      return `geo:${lat},${lng}:${h.name.toLowerCase().replace(/\s+/g, "")}`;
    }
    return `name:${h.name.toLowerCase().replace(/\s+/g, "")}`;
  }

  for (const h of hits) {
    const k = keyOf(h);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(h);
  }

  // Merge each group: pick the richest hit, combine source_ids and merged_sources
  return Array.from(groups.values()).map((group) => {
    const richest = group.reduce((best, cur) => {
      const bestScore = (best.description?.length ?? 0) + (best.photos?.length ?? 0) * 50 + (best.latitude ? 100 : 0);
      const curScore = (cur.description?.length ?? 0) + (cur.photos?.length ?? 0) * 50 + (cur.latitude ? 100 : 0);
      return curScore > bestScore ? cur : best;
    });
    // Combine all source_ids and source list
    const merged_source_ids: Record<string, string> = { ...richest.source_ids };
    const merged_sources = new Set<string>();
    for (const h of group) {
      Object.assign(merged_source_ids, h.source_ids);
      merged_sources.add(h.source);
    }
    return { ...richest, source_ids: merged_source_ids, _merged_sources: Array.from(merged_sources) } as any;
  });
}

// ─── Scoring ──────────────────────────────────────────
function scoreHit(hit: any): EnrichedHit {
  const reasons: string[] = [];
  let score = 0;
  const merged_sources: string[] = hit._merged_sources ?? [hit.source];

  // Wikipedia entry = strongest signal of significance
  if (hit.wikipedia_title || merged_sources.includes("wikipedia")) {
    score += 35;
    reasons.push("Has Wikipedia article");
  }

  // Wikidata = structured knowledge
  if (hit.wikidata_qid || merged_sources.includes("wikidata")) {
    score += 15;
    reasons.push("Has Wikidata entry");
  }

  // Multiple sources agreeing
  if (merged_sources.length >= 2) {
    score += merged_sources.length * 10;
    reasons.push(`Confirmed across ${merged_sources.length} sources`);
  }

  // Has coordinates = real place
  if (hit.latitude && hit.longitude) {
    score += 10;
    reasons.push("Geolocation confirmed");
  }

  // Has photos
  if (hit.photos && hit.photos.length > 0) {
    score += 15;
    reasons.push("Has photos");
  }

  // Has elevation (for peaks)
  if (hit.elevation_m && hit.elevation_m > 2000) {
    score += 5;
    reasons.push(`Notable elevation (${hit.elevation_m}m)`);
  }

  // Description quality
  if (hit.description && hit.description.length > 100) {
    score += 10;
    reasons.push("Rich description");
  }

  return {
    ...hit,
    confidence_score: Math.min(100, score),
    confidence_reasons: reasons,
    has_wikipedia: !!hit.wikipedia_title || merged_sources.includes("wikipedia"),
    has_wikidata: !!hit.wikidata_qid || merged_sources.includes("wikidata"),
    has_photos: !!(hit.photos && hit.photos.length > 0),
    source_count: merged_sources.length,
    merged_sources,
  };
}
