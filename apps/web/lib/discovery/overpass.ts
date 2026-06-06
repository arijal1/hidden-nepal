// lib/discovery/overpass.ts
// OSM Overpass API for bulk discovery in Nepal

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const UA = "HideoutNepal/1.0 (https://hideoutnepal.com; hello@hideoutnepal.com)";

const CATEGORY_SELECTORS: Record<string, string[]> = {
  peak: ['node["natural"="peak"]'],
  heritage: ['node["historic"]', 'way["historic"]'],
  temple: ['node["amenity"="place_of_worship"]'],
  monastery: ['node["amenity"="monastery"]'],
  waterfall: ['node["waterway"="waterfall"]'],
  lake: ['node["natural"="water"]', 'way["natural"="water"]'],
  viewpoint: ['node["tourism"="viewpoint"]'],
  town: ['node["place"~"city|town"]'],
  village: ['node["place"="village"]'],
  museum: ['node["tourism"="museum"]'],
  park: ['relation["boundary"="national_park"]'],
  fort: ['node["historic"="fort"]', 'way["historic"="fort"]'],
  cave: ['node["natural"="cave_entrance"]'],
  hot_spring: ['node["natural"="hot_spring"]'],
};

export const BULK_CATEGORIES = Object.keys(CATEGORY_SELECTORS);

export function buildOverpassQuery(category: string, province?: string, limit = 200, notableOnly: boolean = false): string {
  const selectors = CATEGORY_SELECTORS[category];
  if (!selectors) throw new Error(`Unknown category: ${category}`);

  const areaBlock = province
    ? `area(3600184633)->.np; area[name~"^${province}",i][admin_level=4](area.np)->.searchArea;`
    : `area(3600184633)->.searchArea;`;

  const selectorBlock = selectors.map(s => `${s}(area.searchArea);`).join("\n  ");

  return `[out:json][timeout:60];
${areaBlock}
(
  ${selectorBlock}
);
out center ${limit};`;
}

export type OverpassHit = {
  source: "osm_overpass";
  source_ids: { osm_id: string };
  name: string;
  name_nepali?: string;
  name_alt?: string[];
  category?: string;
  latitude: number;
  longitude: number;
  elevation_m?: number;
  description?: string;
  wikipedia_title?: string;
  wikidata_qid?: string;
  raw: any;
};

export async function queryOverpass(category: string, province?: string, limit = 200, notableOnly: boolean = false): Promise<OverpassHit[]> {
  const ql = buildOverpassQuery(category, province, limit, notableOnly);
  try {
    const r = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": UA,
      },
      body: `data=${encodeURIComponent(ql)}`,
    });
    if (!r.ok) {
      console.error("[Overpass]", r.status, await r.text());
      return [];
    }
    const data = await r.json();
    const elements = data.elements ?? [];

    return elements
      .filter((el: any) => el.tags?.name)
      .map((el: any): OverpassHit => {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        return {
          source: "osm_overpass",
          source_ids: { osm_id: `${el.type}_${el.id}` },
          name: el.tags.name,
          name_nepali: el.tags["name:ne"] ?? undefined,
          name_alt: [el.tags["name:en"], el.tags.alt_name].filter(Boolean),
          category,
          latitude: lat,
          longitude: lon,
          elevation_m: el.tags.ele ? parseInt(el.tags.ele) : undefined,
          description: el.tags.description ?? undefined,
          wikipedia_title: el.tags.wikipedia?.replace(/^en:/, ""),
          wikidata_qid: el.tags.wikidata ?? undefined,
          raw: el,
        };
      })
      .filter((h: OverpassHit) => h.latitude && h.longitude);
  } catch (e) {
    console.error("[Overpass]", e);
    return [];
  }
}
