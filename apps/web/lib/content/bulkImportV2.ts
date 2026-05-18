// lib/content/bulkImportV2.ts
// Architecture: Wikipedia Category Seeds (primary) → OSM/Wikidata validation → Trust scoring → User selects → AI import

import { fetchOSMByCategory, type OSMLocation } from "./openstreetmap";
import {
  getWikipediaArticle,
  getWikimediaImages,
  getNepalCategoryMembers,
  nepalWikiCategoriesFor,
  getWikipediaFullText,
  getWikivoyageArticle,
} from "./wikipedia";
import { searchFlickrPhotos } from "./flickr";
import { createAdminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils/formatters";
import { inferProvince } from "@/lib/mapbox/geocoding";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Nepal strict bounding box ────────────────────────
const NEPAL_BBOX = {
  minLat: 26.347,
  maxLat: 30.447,
  minLng: 80.058,
  maxLng: 88.201,
};

function isInNepal(lat: number, lng: number): boolean {
  return (
    lat >= NEPAL_BBOX.minLat &&
    lat <= NEPAL_BBOX.maxLat &&
    lng >= NEPAL_BBOX.minLng &&
    lng <= NEPAL_BBOX.maxLng
  );
}

// ─── Candidate type ───────────────────────────────────
export interface Candidate {
  osmId?: number;
  wikidataId?: string;
  name: string;
  nameNepali?: string;
  lat: number;
  lng: number;
  category: string;
  subcategory?: string;
  province: string;
  elevation?: number;
  tags: Record;
  wikipediaTitle?: string;
  wikiSummary?: string;
  wikivoyageSnippet?: string;
  imageUrl?: string;
  galleryUrls: string[];
  // Quality signals
  score: number;
  reasons: string[];
  trustScore: number;
  trustReasons: string[];
  // Source tracking
  sources: Array<"wikipedia" | "osm" | "wikidata" | "wikivoyage">;
  coordsVerified: boolean;
  coordSource?: string;
  alreadyExists: boolean;
}

// ─── Category definitions with rich Wikipedia seeds ──
export const IMPORT_CATEGORIES: Record<
  string,
  {
    label: string;
    icon: string;
    description: string;
    subcategories: Record<
      string,
      {
        label: string;
        wikiCategories: string[];
        osmTags: Record;
        minTrustDefault: number;
      }
    >;
  }
> = {
  mountains: {
    label: "Mountains & Peaks",
    icon: "⛰️",
    description: "Himalayan peaks, trekking summits, viewpoints",
    subcategories: {
      "eight-thousanders": {
        label: "Eight-Thousanders",
        wikiCategories: [
          "Eight-thousanders",
          "Mountains of Nepal",
          "Peaks of the Himalayas",
        ],
        osmTags: { natural: "peak", "ele:min": "8000" },
        minTrustDefault: 80,
      },
      "trekking-peaks": {
        label: "Trekking Peaks",
        wikiCategories: [
          "Trekking peaks of Nepal",
          "Mountains of Nepal",
          "Peaks of the Himalayas",
        ],
        osmTags: { natural: "peak" },
        minTrustDefault: 65,
      },
      viewpoints: {
        label: "Viewpoints & Passes",
        wikiCategories: [
          "Mountain passes of Nepal",
          "Viewpoints in Nepal",
          "Himalayan passes",
        ],
        osmTags: { natural: "saddle", tourism: "viewpoint" },
        minTrustDefault: 60,
      },
    },
  },
  temples: {
    label: "Temples & Sacred Sites",
    icon: "🛕",
    description: "Hindu temples, Buddhist sites, sacred pilgrimage spots",
    subcategories: {
      "hindu-temples": {
        label: "Hindu Temples",
        wikiCategories: [
          "Hindu temples in Nepal",
          "Temples in Nepal",
          "Hindu pilgrimage sites in Nepal",
          "Pashupatinath Temple",
          "Muktinath Temple",
        ],
        osmTags: { amenity: "place_of_worship", religion: "hindu" },
        minTrustDefault: 65,
      },
      "buddhist-sites": {
        label: "Buddhist Sites",
        wikiCategories: [
          "Buddhist sites in Nepal",
          "Monasteries in Nepal",
          "Stupas in Nepal",
          "Buddhist temples in Nepal",
        ],
        osmTags: { amenity: "place_of_worship", religion: "buddhist" },
        minTrustDefault: 65,
      },
      stupas: {
        label: "Stupas & Chaityas",
        wikiCategories: [
          "Stupas in Nepal",
          "Chaityas in Nepal",
          "Buddhist architecture in Nepal",
        ],
        osmTags: { historic: "stupa" },
        minTrustDefault: 65,
      },
    },
  },
  heritage: {
    label: "Heritage & History",
    icon: "🏛️",
    description: "UNESCO sites, Newari architecture, durbar squares",
    subcategories: {
      "unesco-sites": {
        label: "UNESCO World Heritage",
        wikiCategories: [
          "World Heritage Sites in Nepal",
          "UNESCO World Heritage Sites in Nepal",
        ],
        osmTags: { heritage: "world_heritage" },
        minTrustDefault: 85,
      },
      "newari-towns": {
        label: "Newari Towns & Cities",
        wikiCategories: [
          "Newari architecture",
          "Towns in Nepal",
          "Cities in Nepal",
          "Durbar squares in Nepal",
        ],
        osmTags: { historic: "town" },
        minTrustDefault: 70,
      },
      "historical-sites": {
        label: "Historical Sites",
        wikiCategories: [
          "Archaeological sites in Nepal",
          "Historic sites in Nepal",
          "Forts in Nepal",
          "Palaces in Nepal",
        ],
        osmTags: { historic: "fort" },
        minTrustDefault: 65,
      },
    },
  },
  lakes: {
    label: "Lakes & Wetlands",
    icon: "💧",
    description: "Alpine lakes, sacred ponds, wetland reserves",
    subcategories: {
      "alpine-lakes": {
        label: "Alpine Lakes",
        wikiCategories: [
          "Lakes of Nepal",
          "Alpine lakes of Nepal",
          "High-altitude lakes in Nepal",
        ],
        osmTags: { natural: "water", water: "lake" },
        minTrustDefault: 60,
      },
      "sacred-lakes": {
        label: "Sacred Lakes",
        wikiCategories: [
          "Sacred lakes of Nepal",
          "Pilgrimage lakes in Nepal",
          "Hindu sacred lakes",
        ],
        osmTags: { natural: "water", religion: "hindu" },
        minTrustDefault: 65,
      },
    },
  },
  "national-parks": {
    label: "National Parks & Reserves",
    icon: "🌿",
    description: "Protected areas, wildlife reserves, conservation areas",
    subcategories: {
      "national-parks": {
        label: "National Parks",
        wikiCategories: [
          "National parks of Nepal",
          "Protected areas of Nepal",
        ],
        osmTags: { boundary: "national_park" },
        minTrustDefault: 75,
      },
      "wildlife-reserves": {
        label: "Wildlife Reserves",
        wikiCategories: [
          "Wildlife reserves of Nepal",
          "Conservation areas of Nepal",
          "Ramsar sites in Nepal",
        ],
        osmTags: { boundary: "protected_area" },
        minTrustDefault: 70,
      },
    },
  },
  trekking: {
    label: "Trekking Routes",
    icon: "🥾",
    description: "Classic treks, teahouse routes, wilderness trails",
    subcategories: {
      "classic-treks": {
        label: "Classic Treks",
        wikiCategories: [
          "Trekking routes in Nepal",
          "Treks in Nepal",
          "Himalayan treks",
          "Annapurna Circuit",
          "Everest Base Camp trek",
        ],
        osmTags: { route: "hiking", network: "lwn" },
        minTrustDefault: 70,
      },
      "remote-treks": {
        label: "Remote & Off-Route",
        wikiCategories: [
          "Remote treks in Nepal",
          "Upper Mustang",
          "Dolpo region",
          "Restricted area treks Nepal",
        ],
        osmTags: { route: "hiking" },
        minTrustDefault: 65,
      },
    },
  },
  valleys: {
    label: "Valleys & Regions",
    icon: "🌄",
    description: "Mountain valleys, highland plateaus, river gorges",
    subcategories: {
      "mountain-valleys": {
        label: "Mountain Valleys",
        wikiCategories: [
          "Valleys of Nepal",
          "Mountain valleys of Nepal",
          "River valleys in Nepal",
        ],
        osmTags: { natural: "valley" },
        minTrustDefault: 60,
      },
      "highland-regions": {
        label: "Highland Regions",
        wikiCategories: [
          "Regions of Nepal",
          "Plateaus of Nepal",
          "Highland areas of Nepal",
        ],
        osmTags: { place: "region" },
        minTrustDefault: 65,
      },
    },
  },
  caves: {
    label: "Caves & Geological",
    icon: "🕳️",
    description: "Limestone caves, rock formations, geological wonders",
    subcategories: {
      caves: {
        label: "Caves",
        wikiCategories: ["Caves in Nepal", "Limestone caves of Nepal"],
        osmTags: { natural: "cave_entrance" },
        minTrustDefault: 60,
      },
    },
  },
  waterfalls: {
    label: "Waterfalls",
    icon: "💦",
    description: "Cascades, plunge pools, seasonal falls",
    subcategories: {
      waterfalls: {
        label: "Waterfalls",
        wikiCategories: [
          "Waterfalls of Nepal",
          "Waterfalls in Nepal",
        ],
        osmTags: { waterway: "waterfall" },
        minTrustDefault: 55,
      },
    },
  },
};

// ─── Distance helper ──────────────────────────────────
function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(x));
}

// ─── Rate limiter for Wikipedia API calls ────────────
async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Strict article quality check ────────────────────
function isValidTouristArticle(
  article: any,
  name: string,
  category: string
): { valid: boolean; reason: string } {
  if (!article) return { valid: false, reason: "No Wikipedia article" };

  const extract = (article.extract ?? "").toLowerCase();
  const title = (article.title ?? "").toLowerCase();

  // Must have meaningful content
  if (!article.extract || article.extract.length < 100) {
    return { valid: false, reason: "Wikipedia article too short (<100 chars)" };
  }

  // Disambiguation pages are NOT valid destinations
  if (
    extract.includes("may refer to") ||
    extract.includes("can refer to") ||
    title.includes("(disambiguation)")
  ) {
    return { valid: false, reason: "Wikipedia disambiguation page" };
  }

  // Must be Nepal-related
  const nepalKeywords = [
    "nepal",
    "nepali",
    "himalaya",
    "kathmandu",
    "karnali",
    "gandaki",
    "bagmati",
    "lumbini province",
    "sudurpashchim",
    "madhesh",
  ];
  const hasNepalContext = nepalKeywords.some((kw) => extract.includes(kw));
  if (!hasNepalContext) {
    return { valid: false, reason: "Article not Nepal-related" };
  }

  // Category-specific relevance checks
  const categoryKeywords: Record = {
    mountains: ["mountain", "peak", "summit", "elevation", "metres", "meters", "climb", "trek", "himalaya"],
    temples: ["temple", "shrine", "mandir", "stupa", "monastery", "sacred", "pilgrimage", "worship", "religious"],
    heritage: ["heritage", "historic", "architecture", "century", "palace", "durbar", "ancient", "fort"],
    lakes: ["lake", "pond", "tal", "kunda", "water", "wetland"],
    "national-parks": ["national park", "reserve", "wildlife", "conservation", "protected", "forest"],
    trekking: ["trek", "trail", "route", "hike", "pass", "base camp"],
    valleys: ["valley", "gorge", "canyon", "khola", "river", "basin"],
    caves: ["cave", "cavern", "limestone", "underground"],
    waterfalls: ["waterfall", "falls", "cascade", "plunge"],
  };

  const relevantKeywords = categoryKeywords[category] ?? [];
  if (relevantKeywords.length > 0) {
    const isRelevant = relevantKeywords.some((kw) => extract.includes(kw));
    if (!isRelevant) {
      return {
        valid: false,
        reason: `Article not relevant to category "${category}"`,
      };
    }
  }

  return { valid: true, reason: "Valid tourist destination article" };
}

// ─── Wikidata coordinate lookup ───────────────────────
async function getWikidataCoords(
  wikidataId: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${wikidataId}&property=P625&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "HiddenNepal/1.0 (travel platform)" },
    });
    const data = await res.json();
    const claims = data?.claims?.P625;
    if (!claims?.[0]) return null;
    const coord = claims[0].mainsnak?.datavalue?.value;
    if (!coord?.latitude || !coord?.longitude) return null;
    return { lat: coord.latitude, lng: coord.longitude };
  } catch {
    return null;
  }
}

// ─── Wikipedia coordinate lookup ─────────────────────
async function getWikipediaCoords(
  title: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    const encoded = encodeURIComponent(title);
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "HiddenNepal/1.0 (travel platform)" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.coordinates) {
      return { lat: data.coordinates.lat, lng: data.coordinates.lon };
    }
    return null;
  } catch {
    return null;
  }
}

// ─── Enhanced trust scoring ───────────────────────────
function computeTrustScore(params: {
  inOSM: boolean;
  hasWikipedia: boolean;
  hasWikidata: boolean;
  hasWikivoyage: boolean;
  coordsVerified: boolean;
  coordDistKm?: number;
  articleLength: number;
  imageCount: number;
  hasNepaliName: boolean;
  hasElevation: boolean;
  hasOfficialWebsite: boolean;
  osmTagCount: number;
  articleQuality: boolean;
  isInNepalBbox: boolean;
  categoryRelevant: boolean;
}): { trustScore: number; trustReasons: string[] } {
  let trustScore = 0;
  const trustReasons: string[] = [];

  // ── Hard disqualifiers ─────────────────────────────
  if (!params.isInNepalBbox) {
    return {
      trustScore: 0,
      trustReasons: ["✗ Coordinates outside Nepal — disqualified"],
    };
  }

  if (!params.categoryRelevant) {
    return {
      trustScore: 5,
      trustReasons: ["✗ Article not relevant to selected category"],
    };
  }

  // ── Source presence (40 pts max) ───────────────────
  if (params.hasWikipedia && params.articleQuality) {
    trustScore += 25;
    trustReasons.push("✓ Quality Wikipedia article");
  } else if (params.hasWikipedia) {
    trustScore += 10;
    trustReasons.push("~ Weak Wikipedia article");
  }

  if (params.inOSM) {
    trustScore += 10;
    trustReasons.push("✓ Verified in OpenStreetMap");
  }

  if (params.hasWikidata) {
    trustScore += 5;
    trustReasons.push("✓ Has Wikidata entity");
  }

  // ── Coordinate cross-validation (25 pts max) ───────
  if (params.coordsVerified && params.coordDistKm !== undefined) {
    if (params.coordDistKm < 0.5) {
      trustScore += 25;
      trustReasons.push(`✓ Coords match within 500m (${(params.coordDistKm * 1000).toFixed(0)}m)`);
    } else if (params.coordDistKm < 2) {
      trustScore += 18;
      trustReasons.push(`✓ Coords match within 2km (${params.coordDistKm.toFixed(1)}km)`);
    } else if (params.coordDistKm < 5) {
      trustScore += 10;
      trustReasons.push(`~ Coords roughly agree (${params.coordDistKm.toFixed(1)}km)`);
    } else if (params.coordDistKm < 15) {
      trustScore += 3;
      trustReasons.push(`⚠ Coord mismatch — ${params.coordDistKm.toFixed(0)}km apart`);
    } else {
      trustScore -= 10;
      trustReasons.push(`✗ Coord mismatch — ${params.coordDistKm.toFixed(0)}km apart`);
    }
  } else if (params.hasWikipedia && !params.coordsVerified) {
    // Wikipedia article found but couldn't verify coords
    trustScore += 5;
    trustReasons.push("~ Wikipedia article (coords unverified)");
  }

  // ── Content richness (20 pts max) ──────────────────
  if (params.articleLength > 2000) {
    trustScore += 10;
    trustReasons.push(`✓ Rich Wikipedia article (${(params.articleLength / 1000).toFixed(1)}k chars)`);
  } else if (params.articleLength > 500) {
    trustScore += 5;
    trustReasons.push(`~ Moderate Wikipedia article (${params.articleLength} chars)`);
  }

  if (params.hasWikivoyage) {
    trustScore += 8;
    trustReasons.push("✓ Wikivoyage travel guide entry");
  }

  if (params.imageCount >= 5) {
    trustScore += 7;
    trustReasons.push(`✓ ${params.imageCount} photos`);
  } else if (params.imageCount >= 2) {
    trustScore += 4;
    trustReasons.push(`✓ ${params.imageCount} photos`);
  } else if (params.imageCount === 1) {
    trustScore += 2;
    trustReasons.push("~ 1 photo");
  }

  // ── Supporting signals (15 pts max) ────────────────
  if (params.hasNepaliName) {
    trustScore += 3;
    trustReasons.push("✓ Nepali name available");
  }
  if (params.hasElevation) {
    trustScore += 3;
    trustReasons.push("✓ Elevation data present");
  }
  if (params.hasOfficialWebsite) {
    trustScore += 3;
    trustReasons.push("✓ Official website");
  }
  if (params.osmTagCount >= 5) {
    trustScore += 3;
    trustReasons.push(`✓ Well-tagged in OSM (${params.osmTagCount} tags)`);
  } else if (params.osmTagCount >= 10) {
    trustScore += 6;
    trustReasons.push(`✓ Richly tagged in OSM (${params.osmTagCount} tags)`);
  }

  return {
    trustScore: Math.min(100, Math.max(0, trustScore)),
    trustReasons,
  };
}

// ─── Wikipedia-first candidate builder ───────────────
async function buildCandidateFromWikiSeed(params: {
  title: string;
  wikiLat?: number;
  wikiLng?: number;
  thumbnail?: string;
  extract?: string;
  category: string;
  subcategory?: string;
  existingSlugs: Set;
  existingNames: Set;
}): Promise {
  const {
    title,
    wikiLat,
    wikiLng,
    thumbnail,
    extract,
    category,
    subcategory,
    existingSlugs,
    existingNames,
  } = params;

  try {
    // 1. Fetch full Wikipedia article
    let article: any = null;
    let articleCoords: { lat: number; lng: number } | null = null;
    let lat = wikiLat;
    let lng = wikiLng;

    try {
      article = await getWikipediaArticle(title);
      if (article) {
        // Extract coords from article
        if ((article as any).coordinates?.lat && (article as any).coordinates?.lon) {
          articleCoords = {
            lat: (article as any).coordinates.lat,
            lng: (article as any).coordinates.lon,
          };
          // Use article coords if we don't have seed coords
          if (!lat || !lng) {
            lat = articleCoords.lat;
            lng = articleCoords.lng;
          }
        } else {
          // Try REST API for coords
          const wikiCoords = await getWikipediaCoords(title);
          if (wikiCoords) {
            articleCoords = wikiCoords;
            if (!lat || !lng) {
              lat = wikiCoords.lat;
              lng = wikiCoords.lng;
            }
          }
        }
      }
    } catch {}

    // 2. Must have valid coords in Nepal
    if (!lat || !lng || !isInNepal(lat, lng)) return null;

    // 3. Validate article relevance
    const articleText = article?.extract ?? extract ?? "";
    const { valid: isValidArticle, reason: articleValidReason } =
      isValidTouristArticle({ ...article, extract: articleText }, title, category);

    // 4. OSM lookup to cross-validate coords
    let osmMatch: OSMLocation | null = null;
    let osmCoords: { lat: number; lng: number } | null = null;
    let coordDistKm: number | undefined;
    let coordsVerified = false;
    let coordSource = "wikipedia";
    const sources: Array<"wikipedia" | "osm" | "wikidata" | "wikivoyage"> = [];

    if (isValidArticle || articleText.length > 100) {
      sources.push("wikipedia");
    }

    // 5. Wikidata coords for additional validation
    let wikidataId: string | undefined;
    if (article?.wikidata) {
      wikidataId = article.wikidata;
      try {
        const wdCoords = await getWikidataCoords(wikidataId!);
        if (wdCoords) {
          osmCoords = wdCoords;
          sources.push("wikidata");
          if (lat && lng) {
            coordDistKm = haversineKm({ lat, lng }, wdCoords);
            coordsVerified = coordDistKm < 10;
            coordSource = "wikipedia+wikidata";
          }
        }
      } catch {}
    }

    // 6. OSM lookup
    try {
      // Search OSM nearby using existing fetchOSMByCategory
      const osmResults = await fetchOSMByCategory(category);
      // Find closest OSM match by name or proximity
      const nameMatch = osmResults.find(
        (o) =>
          o.name.toLowerCase() === title.toLowerCase() ||
          o.name.toLowerCase().includes(title.toLowerCase().split(" ")[0])
      );
      const proximityMatch = osmResults.find(
        (o) => haversineKm({ lat: lat!, lng: lng! }, { lat: o.lat, lng: o.lng }) < 2
      );
      osmMatch = nameMatch ?? proximityMatch ?? null;

      if (osmMatch) {
        sources.push("osm");
        osmCoords = { lat: osmMatch.lat, lng: osmMatch.lng };
        const distToOSM = haversineKm(
          { lat: lat!, lng: lng! },
          { lat: osmMatch.lat, lng: osmMatch.lng }
        );
        if (!coordsVerified || distToOSM < (coordDistKm ?? 999)) {
          coordDistKm = distToOSM;
          coordsVerified = distToOSM < 5;
          coordSource = "wikipedia+osm";
        }
      }
    } catch {}

    // 7. Images
    let imageUrl: string | undefined = thumbnail;
    let galleryUrls: string[] = [];

    try {
      const wikiImages = await getWikimediaImages(title, 8);
      if (!imageUrl && wikiImages[0]) imageUrl = wikiImages[0];
      galleryUrls = wikiImages
        .filter((u) => u !== imageUrl)
        .filter((u) => {
          // Filter out flags, icons, maps — these are usually SVG decorations
          const lower = u.toLowerCase();
          return (
            !lower.includes("flag") &&
            !lower.includes("icon") &&
            !lower.includes("logo") &&
            !lower.includes("map") &&
            !lower.includes(".svg")
          );
        })
        .slice(0, 6);
    } catch {}

    if (!imageUrl || galleryUrls.length < 2) {
      try {
        const flickr = await searchFlickrPhotos(`${title} Nepal`, 5);
        if (!imageUrl && flickr[0]) imageUrl = flickr[0].url;
        for (const p of flickr) {
          if (p.url === imageUrl) continue;
          if (!galleryUrls.includes(p.url) && galleryUrls.length < 5) {
            galleryUrls.push(p.url);
          }
        }
      } catch {}
    }

    // 8. Wikivoyage
    let wikivoyageSnippet: string | undefined;
    try {
      const wv = await getWikivoyageArticle(title);
      if (wv && wv.length > 100) {
        wikivoyageSnippet = wv.slice(0, 400);
        sources.push("wikivoyage");
      }
    } catch {}

    // 9. Province
    const province = inferProvince(lat, lng);

    // 10. Elevation from OSM
    const elevation = osmMatch?.elevation;

    // 11. Nepali name
    const nameNepali = osmMatch?.nameNepali;

    // 12. Existing check
    const slug = slugify(title);
    const alreadyExists =
      existingSlugs.has(slug) || existingNames.has(title.toLowerCase());

    // 13. Compute trust score
    const totalImages = (imageUrl ? 1 : 0) + galleryUrls.length;
    const articleLength = articleText.length;

    const { trustScore, trustReasons } = computeTrustScore({
      inOSM: !!osmMatch,
      hasWikipedia: !!article,
      hasWikidata: !!wikidataId,
      hasWikivoyage: !!wikivoyageSnippet,
      coordsVerified,
      coordDistKm,
      articleLength,
      imageCount: totalImages,
      hasNepaliName: !!nameNepali,
      hasElevation: !!elevation,
      hasOfficialWebsite: !!(osmMatch?.website),
      osmTagCount: Object.keys(osmMatch?.tags ?? {}).length,
      articleQuality: isValidArticle,
      isInNepalBbox: isInNepal(lat, lng),
      categoryRelevant: isValidArticle,
    });

    // 14. Quality score (for display/sorting)
    const reasons: string[] = [];
    let score = 0;
    if (isValidArticle) { score += 30; reasons.push("Relevant Wikipedia article"); }
    if (wikidataId) { score += 15; reasons.push("Wikidata entity"); }
    if (osmMatch) { score += 20; reasons.push("Verified in OSM"); }
    if (wikivoyageSnippet) { score += 15; reasons.push("Wikivoyage entry"); }
    if (totalImages >= 3) { score += 10; reasons.push(`${totalImages} photos`); }
    if (elevation) { score += 5; reasons.push(`Elevation: ${elevation}m`); }
    if (nameNepali) { score += 5; reasons.push("Bilingual name"); }
    score = Math.min(100, score);

    return {
      osmId: osmMatch?.id,
      wikidataId,
      name: title,
      nameNepali,
      lat,
      lng,
      category,
      subcategory,
      province,
      elevation,
      tags: osmMatch?.tags ?? { source: "wikipedia_category" },
      wikipediaTitle: article?.title ?? title,
      wikiSummary: (article?.extract ?? extract)?.slice(0, 400),
      wikivoyageSnippet,
      imageUrl,
      galleryUrls,
      score,
      reasons,
      trustScore,
      trustReasons,
      sources,
      coordsVerified,
      coordSource,
      alreadyExists,
    };
  } catch {
    return null;
  }
}

// ─── Deduplicate candidates ───────────────────────────
function deduplicateCandidates(candidates: Candidate[]): Candidate[] {
  const seen = new Map();

  for (const c of candidates) {
    const nameKey = c.name.toLowerCase().trim();

    if (seen.has(nameKey)) {
      // Keep the one with higher trust score
      const existing = seen.get(nameKey)!;
      if (c.trustScore > existing.trustScore) {
        seen.set(nameKey, c);
      }
      continue;
    }

    // Check for geographic duplicates (within 500m)
    let isDuplicate = false;
    for (const [, existing] of seen) {
      const distKm = haversineKm(
        { lat: c.lat, lng: c.lng },
        { lat: existing.lat, lng: existing.lng }
      );
      if (distKm < 0.5 && c.category === existing.category) {
        // Keep higher trust score
        if (c.trustScore > existing.trustScore) {
          seen.delete(existing.name.toLowerCase().trim());
          seen.set(nameKey, c);
        }
        isDuplicate = true;
        break;
      }
    }

    if (!isDuplicate) {
      seen.set(nameKey, c);
    }
  }

  return Array.from(seen.values());
}

// ─── DISCOVER: Wikipedia-first pipeline ──────────────
export async function* discoverCandidates(options: {
  category: string;
  subcategory?: string;
  minScore?: number;
  minTrust?: number;
  maxResults?: number;
  province?: string;
  hideDuplicates?: boolean;
  requireWikipedia?: boolean;
  requirePhoto?: boolean;
  requireOSMValidation?: boolean;
}): AsyncGenerator<{
  type: string;
  current?: number;
  total?: number;
  message?: string;
  candidate?: Candidate;
  error?: string;
  stats?: Record;
}> {
  const {
    category,
    subcategory,
    minScore = 0,
    minTrust = 60,
    maxResults = 30,
    province,
    hideDuplicates = true,
    requireWikipedia = true,
    requirePhoto = false,
    requireOSMValidation = false,
  } = options;

  const supabase = createAdminClient();

  // ── Validate category ─────────────────────────────
  const categoryDef = IMPORT_CATEGORIES[category];
  if (!categoryDef) {
    yield { type: "fatal", error: `Unknown category: ${category}. Valid: ${Object.keys(IMPORT_CATEGORIES).join(", ")}` };
    return;
  }

  // ── Resolve subcategories to search ──────────────
  const subcatsToSearch = subcategory
    ? { [subcategory]: categoryDef.subcategories[subcategory] }
    : categoryDef.subcategories;

  if (!subcatsToSearch || Object.keys(subcatsToSearch).length === 0) {
    yield { type: "fatal", error: `No subcategories found for ${category}` };
    return;
  }

  yield {
    type: "start",
    message: `🔍 Searching Wikipedia categories for ${categoryDef.label}…`,
  };

  // ── Get existing destinations to skip ────────────
  const { data: existing } = await supabase
    .from("destinations")
    .select("slug, name");
  const existingSlugs = new Set((existing ?? []).map((d: any) => d.slug));
  const existingNames = new Set((existing ?? []).map((d: any) => d.name.toLowerCase()));

  // ── Collect Wikipedia seeds ───────────────────────
  const allSeeds: Array<{
    name: string;
    lat?: number;
    lng?: number;
    thumbnail?: string;
    extract?: string;
    subcategory: string;
  }> = [];

  const seenTitles = new Set();
  let totalWikiCats = 0;

  for (const [subcatKey, subcatDef] of Object.entries(subcatsToSearch)) {
    if (!subcatDef) continue;

    for (const wikiCat of subcatDef.wikiCategories) {
      totalWikiCats++;
      try {
        yield {
          type: "progress",
          message: `📚 Fetching Wikipedia category: "${wikiCat}"…`,
        };

        const members = await getNepalCategoryMembers(wikiCat, 60);
        let added = 0;

        for (const m of members) {
          if (seenTitles.has(m.title.toLowerCase())) continue;

          // Pre-filter: must have coords or we'll try to get them
          // Must be in Nepal bbox if coords provided
          if (m.lat && m.lng && !isInNepal(m.lat, m.lng)) continue;

          seenTitles.add(m.title.toLowerCase());
          allSeeds.push({
            name: m.title,
            lat: m.lat,
            lng: m.lng,
            thumbnail: m.thumbnail,
            extract: m.extract,
            subcategory: subcatKey,
          });
          added++;
        }

        yield {
          type: "progress",
          message: `  → ${added} new seeds from "${wikiCat}" (${allSeeds.length} total)`,
        };

        await sleep(200); // Respect Wikipedia rate limits
      } catch (err: any) {
        yield {
          type: "warning",
          message: `⚠ Failed to fetch category "${wikiCat}": ${err.message}`,
        };
      }
    }
  }

  if (allSeeds.length === 0) {
    yield {
      type: "fatal",
      error: `No Wikipedia seeds found for category "${category}". Try a broader category.`,
    };
    return;
  }

  yield {
    type: "progress",
    message: `✓ Collected ${allSeeds.length} Wikipedia seeds from ${totalWikiCats} categories. Enriching…`,
    total: allSeeds.length,
  };

  // ── Process each seed ─────────────────────────────
  const rawCandidates: Candidate[] = [];
  const stats = {
    processed: 0,
    passed: 0,
    failedCoords: 0,
    failedRelevance: 0,
    failedTrust: 0,
    failedProvince: 0,
    alreadyExists: 0,
    errors: 0,
  };

  for (let i = 0; i < allSeeds.length; i++) {
    const seed = allSeeds[i];

    if (i % 3 === 0) {
      yield {
        type: "progress",
        current: i,
        total: allSeeds.length,
        message: `🔍 Enriching ${i + 1}/${allSeeds.length}: ${seed.name}`,
        stats,
      };
    }

    try {
      stats.processed++;

      const candidate = await buildCandidateFromWikiSeed({
        title: seed.name,
        wikiLat: seed.lat,
        wikiLng: seed.lng,
        thumbnail: seed.thumbnail,
        extract: seed.extract,
        category,
        subcategory: seed.subcategory,
        existingSlugs,
        existingNames,
      });

      if (!candidate) {
        stats.failedCoords++;
        continue;
      }

      // ── Apply filters ─────────────────────────────
      if (hideDuplicates && candidate.alreadyExists) {
        stats.alreadyExists++;
        continue;
      }

      if (candidate.trustScore < minTrust) {
        stats.failedTrust++;
        continue;
      }

      if (candidate.score < minScore) {
        stats.failedTrust++;
        continue;
      }

      if (requireWikipedia && !candidate.wikipediaTitle) {
        stats.failedRelevance++;
        continue;
      }

      if (requirePhoto && !candidate.imageUrl) {
        stats.failedRelevance++;
        continue;
      }

      if (requireOSMValidation && !candidate.osmId) {
        stats.failedRelevance++;
        continue;
      }

      if (province && province !== "all") {
        if (candidate.province !== province) {
          stats.failedProvince++;
          continue;
        }
      }

      stats.passed++;
      rawCandidates.push(candidate);
      await sleep(100); // Rate limit between enrichment calls
    } catch (err: any) {
      stats.errors++;
    }
  }

  // ── Deduplicate ───────────────────────────────────
  const deduplicated = deduplicateCandidates(rawCandidates);

  // ── Sort: trust score DESC, then quality score DESC ─
  deduplicated.sort((a, b) => {
    if (b.trustScore !== a.trustScore) return b.trustScore - a.trustScore;
    return b.score - a.score;
  });

  const top = deduplicated.slice(0, maxResults);

  // ── Yield results ──────────────────────────────────
  for (const c of top) {
    yield { type: "candidate", candidate: c };
  }

  yield {
    type: "done",
    message: `Found ${top.length} quality candidates.`,
    stats: {
      ...stats,
      totalSeeds: allSeeds.length,
      afterDedup: deduplicated.length,
      returned: top.length,
    },
  };
}

// ─── IMPORT: AI enrich + save selected candidates ────
export async function* importSelected(options: {
  candidates: Candidate[];
  publish: boolean;
}): AsyncGenerator<{
  type: string;
  current?: number;
  total?: number;
  message?: string;
  name?: string;
  slug?: string;
  error?: string;
}> {
  const { candidates, publish } = options;
  const supabase = createAdminClient();

  yield {
    type: "start",
    total: candidates.length,
    message: `Importing ${candidates.length} destinations…`,
  };

  let added = 0;
  let failed = 0;

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    yield {
      type: "progress",
      current: i,
      total: candidates.length,
      name: c.name,
      message: `(${i + 1}/${candidates.length}) Enriching: ${c.name}`,
    };

    try {
      const slug = slugify(c.name);

      // ── Check for existing slug before insert ─────
      const { data: existingCheck } = await supabase
        .from("destinations")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();

      if (existingCheck) {
        yield {
          type: "skip",
          name: c.name,
          message: `Skipped — already exists (slug: ${slug})`,
        };
        continue;
      }

      // ── Fetch rich context for AI ─────────────────
      const wikiTitle = c.wikipediaTitle ?? c.name;
      const [wikiFullText, wikivoyageText] = await Promise.all([
        getWikipediaFullText(wikiTitle).catch(() => ""),
        getWikivoyageArticle(c.name).catch(() => ""),
      ]);

      // ── Build AI prompt ───────────────────────────
      const relevantTags = Object.entries(c.tags)
        .filter(
          ([k]) =>
            ![
              "source",
              "created_by",
              "name",
              "name:en",
              "name:ne",
              "wikipedia",
              "wikidata",
            ].includes(k)
        )
        .map(([k, v]) => `${k}=${v}`)
        .join(", ");

      const prompt = `You are writing for Hidden Nepal — a curated travel platform. Think New York Times Travel section, not TripAdvisor.

VOICE: Editorial. Knowledgeable. Specific. Restrained.

FORBIDDEN PHRASES (these kill credibility):
- "Hidden gem", "must-visit", "breathtaking", "stunning", "spectacular"  
- "Nestled in", "tucked away", "off the beaten path"
- "Embark on a journey", "immerse yourself", "discover the magic"
- "A unique experience", "unlike anywhere else"
- Opening with "X is a beautiful/famous/popular…"

STRONG OPENING EXAMPLES:
✓ "The walk in takes three days through pine forests inhabited by red pandas, which is part of the point."
✓ "Cars are banned in Bandipur, which is what saved it."
✓ "Pashupatinath functions less as a temple than as a city of the dead — the cremation ghats run continuously."

TAGLINE EXAMPLES:
✓ "Nepal's largest lake, at 3,000m in the country's least-visited province"
✓ "A 17th-century Newari town frozen in stone — and entirely car-free"
✗ "Discover the natural beauty of [place]"

HIGHLIGHT EXAMPLES:
✓ "Sunrise from Tundikhel ridge — 15-min walk from the square, Annapurna panorama"
✓ "Khadga Devi Temple — sword sanctuary opened ceremonially every 12 years"
✗ "Enjoy breathtaking views" / "Experience the local culture"

Return ONLY valid JSON (no markdown, no preamble):

{
  "tagline": "ONE specific, evocative line (10-18 words). No clichés.",
  "description": "400-550 words. Open with a specific detail or scene. Cover: what makes it culturally/geographically distinctive, what travelers actually experience, practical context (best access, when to go), cultural significance. Write like a knowledgeable friend.",
  "highlights": ["5-7 specific, concrete things to see/do. Not generic. Think: specific viewpoint names, ritual timings, access details."],
  "bestSeason": ["list only: Spring, Summer, Monsoon, Autumn, Winter — whichever apply"],
  "tags": ["6-10 lowercase descriptive tags"],
  "warnings": ["practical warnings: altitude, permits, road access, monsoon closures — only if relevant"],
  "seoTitle": "55-65 char SEO title — specific, includes location",
  "seoDescription": "140-160 char meta description — informative, not hypey",
  "isHiddenGem": true or false — true only if NOT in mainstream guides (Lonely Planet, Rough Guide, etc.)
}

DESTINATION DATA:
Name: ${c.name}${c.nameNepali ? ` (${c.nameNepali})` : ""}
Province: ${c.province}
Coordinates: ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}
Category: ${c.category}${c.subcategory ? ` / ${c.subcategory}` : ""}
${c.elevation ? `Elevation: ${c.elevation}m` : ""}
${relevantTags ? `OSM tags: ${relevantTags}` : ""}
Trust score: ${c.trustScore}/100 (${c.trustReasons.join(", ")})
Sources: ${c.sources.join(", ")}
${c.wikiSummary ? `Wikipedia summary:\n${c.wikiSummary}` : ""}
${wikiFullText ? `\nFull Wikipedia article:\n${wikiFullText.slice(0, 8000)}` : ""}
${wikivoyageText ? `\nWikivoyage entry:\n${wikivoyageText.slice(0, 3000)}` : ""}

ACCURACY NOTE: Only include specific details you are certain about from the provided sources. If unsure about specific names, dates, or events, write generally rather than fabricate.`;

      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 2800,
        temperature: 0.65,
        messages: [{ role: "user", content: prompt }],
      });

      const raw = (response.content[0] as any)?.text ?? "{}";
      let jsonText = raw.trim()
        .replace(/^```json\s*/gm, "")
        .replace(/^```\s*/gm, "")
        .replace(/```\s*$/gm, "");
      const firstBrace = jsonText.indexOf("{");
      const lastBrace = jsonText.lastIndexOf("}");
      if (firstBrace !== -1) jsonText = jsonText.slice(firstBrace, lastBrace + 1);

      let aiData: any = {};
      try {
        aiData = JSON.parse(jsonText);
      } catch (parseErr: any) {
        throw new Error(`AI JSON parse failed: ${parseErr.message}. Raw: ${jsonText.slice(0, 200)}`);
      }

      // ── Save to DB ────────────────────────────────
      const { error: dbError } = await supabase.from("destinations").insert({
        name: c.name,
        name_nepali: c.nameNepali ?? null,
        slug,
        tagline: aiData.tagline ?? null,
        description: aiData.description ?? null,
        province: c.province,
        category: c.category,
        is_hidden_gem: aiData.isHiddenGem ?? false,
        is_published: publish,
        coordinates: `SRID=4326;POINT(${c.lng} ${c.lat})`,
        elevation_m: c.elevation ?? null,
        best_season: aiData.bestSeason ?? [],
        highlights: aiData.highlights ?? [],
        warnings: aiData.warnings ?? [],
        tags: aiData.tags ?? [],
        cover_image_url: c.imageUrl ?? null,
        gallery_urls: c.galleryUrls ?? [],
        seo_title: aiData.seoTitle ?? null,
        seo_description: aiData.seoDescription ?? null,
        osm_id: c.osmId ?? null,
        wikidata_id: c.wikidataId ?? null,
        trust_score: c.trustScore,
        source: "bulk_import_v2",
      });

      if (dbError) {
        failed++;
        yield { type: "fail", name: c.name, error: dbError.message };
        continue;
      }

      added++;
      yield { type: "success", name: c.name, slug };

      await sleep(500); // Avoid AI rate limits
    } catch (err: any) {
      failed++;
      yield {
        type: "fail",
        name: c.name,
        error: err.message ?? String(err),
      };
    }
  }

  yield {
    type: "done",
    message: `✓ ${added} imported successfully, ${failed} failed.`,
  };
}

// ─── Export category list for UI ─────────────────────
export function getAvailableCategories() {
  return Object.entries(IMPORT_CATEGORIES).map(([key, def]) => ({
    key,
    label: def.label,
    icon: def.icon,
    description: def.description,
    subcategories: Object.entries(def.subcategories).map(
      ([subKey, subDef]) => ({
        key: subKey,
        label: subDef.label,
        minTrustDefault: subDef.minTrustDefault,
      })
    ),
  }));
}
