// lib/content/bulkImportV2.ts - Updated IMPORT_CATEGORIES and resolver

// ─── Extended category definitions ───────────────────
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
        osmTags: { natural: "peak" },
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
        osmTags: { tourism: "viewpoint" },
        minTrustDefault: 60,
      },
    },
  },

  // ── Viewpoint as its own top-level (common query) ──
  viewpoint: {
    label: "Viewpoints",
    icon: "🔭",
    description: "Panoramic viewpoints, sunrise spots, mountain vistas",
    subcategories: {
      "hill-viewpoints": {
        label: "Hill & Ridge Viewpoints",
        wikiCategories: [
          "Viewpoints in Nepal",
          "Hills in Nepal",
          "Tourist attractions in Nepal",
        ],
        osmTags: { tourism: "viewpoint" },
        minTrustDefault: 55,
      },
      "sunrise-spots": {
        label: "Sunrise / Sunset Spots",
        wikiCategories: [
          "Viewpoints in Nepal",
          "Tourist attractions in Kathmandu",
          "Tourist attractions in Pokhara",
        ],
        osmTags: { tourism: "viewpoint" },
        minTrustDefault: 55,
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
          "Shakti Peethas in Nepal",
        ],
        osmTags: { amenity: "place_of_worship", religion: "hindu" },
        minTrustDefault: 65,
      },
      "buddhist-sites": {
        label: "Buddhist Sites & Monasteries",
        wikiCategories: [
          "Buddhist sites in Nepal",
          "Monasteries in Nepal",
          "Buddhist temples in Nepal",
          "Tibetan Buddhist monasteries in Nepal",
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

  // ── Monastery as standalone (very common search) ───
  monastery: {
    label: "Monasteries & Gompas",
    icon: "🏯",
    description: "Tibetan Buddhist monasteries, gompas, retreat centres",
    subcategories: {
      "tibetan-monasteries": {
        label: "Tibetan Monasteries",
        wikiCategories: [
          "Monasteries in Nepal",
          "Tibetan Buddhist monasteries in Nepal",
          "Buddhist monasteries in Nepal",
          "Gompas in Nepal",
        ],
        osmTags: { amenity: "monastery" },
        minTrustDefault: 65,
      },
      "highland-gompas": {
        label: "Highland Gompas",
        wikiCategories: [
          "Monasteries in Mustang District",
          "Monasteries in Solukhumbu District",
          "Buddhist monasteries in Nepal",
        ],
        osmTags: { building: "monastery" },
        minTrustDefault: 60,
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
        label: "Newari Towns & Durbar Squares",
        wikiCategories: [
          "Newari architecture",
          "Durbar squares in Nepal",
          "Towns in Nepal",
          "Cities in Kathmandu Valley",
        ],
        osmTags: { historic: "town" },
        minTrustDefault: 70,
      },
      "historical-sites": {
        label: "Forts, Palaces & Ruins",
        wikiCategories: [
          "Archaeological sites in Nepal",
          "Forts in Nepal",
          "Palaces in Nepal",
          "Historic sites in Nepal",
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
        label: "Sacred & Pilgrimage Lakes",
        wikiCategories: [
          "Sacred lakes of Nepal",
          "Pilgrimage sites in Nepal",
          "Lakes of Nepal",
        ],
        osmTags: { natural: "water" },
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
        label: "Wildlife & Conservation Areas",
        wikiCategories: [
          "Wildlife reserves of Nepal",
          "Conservation areas of Nepal",
          "Ramsar sites in Nepal",
          "Bird sanctuaries in Nepal",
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
        ],
        osmTags: { route: "hiking" },
        minTrustDefault: 70,
      },
      "remote-treks": {
        label: "Remote & Restricted Area Treks",
        wikiCategories: [
          "Upper Mustang",
          "Dolpo region",
          "Restricted area treks Nepal",
          "Remote treks in Nepal",
        ],
        osmTags: { route: "hiking" },
        minTrustDefault: 65,
      },
      "base-camps": {
        label: "Base Camps",
        wikiCategories: [
          "Base camps in Nepal",
          "Everest Base Camp",
          "Annapurna Base Camp",
        ],
        osmTags: { tourism: "camp_site" },
        minTrustDefault: 70,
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
        label: "Highland Regions & Plateaus",
        wikiCategories: [
          "Regions of Nepal",
          "Plateaus of Nepal",
          "Districts of Nepal",
        ],
        osmTags: { place: "region" },
        minTrustDefault: 65,
      },
    },
  },

  // ── Village as standalone (popular content type) ───
  village: {
    label: "Villages & Towns",
    icon: "🏘️",
    description: "Traditional villages, hilltop towns, ethnic settlements",
    subcategories: {
      "newari-villages": {
        label: "Newari Villages",
        wikiCategories: [
          "Newari culture",
          "Villages in Kathmandu Valley",
          "Newari architecture",
        ],
        osmTags: { place: "village" },
        minTrustDefault: 60,
      },
      "hill-villages": {
        label: "Hill & Mountain Villages",
        wikiCategories: [
          "Villages in Nepal",
          "Hill stations in Nepal",
          "Tourist villages in Nepal",
        ],
        osmTags: { place: "village" },
        minTrustDefault: 55,
      },
      "ethnic-settlements": {
        label: "Indigenous & Ethnic Communities",
        wikiCategories: [
          "Tharu people",
          "Gurung people",
          "Tamang people",
          "Indigenous peoples of Nepal",
        ],
        osmTags: { place: "village" },
        minTrustDefault: 55,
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
        wikiCategories: [
          "Caves in Nepal",
          "Limestone caves of Nepal",
        ],
        osmTags: { natural: "cave_entrance" },
        minTrustDefault: 60,
      },
      geological: {
        label: "Geological Formations",
        wikiCategories: [
          "Geological formations in Nepal",
          "Natural landmarks of Nepal",
        ],
        osmTags: { natural: "arch" },
        minTrustDefault: 55,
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

  // ── Festivals (importable as destination-linked) ───
  festival: {
    label: "Festivals & Events",
    icon: "🎉",
    description: "Major festivals, religious events, cultural celebrations",
    subcategories: {
      "religious-festivals": {
        label: "Religious Festivals",
        wikiCategories: [
          "Festivals in Nepal",
          "Hindu festivals in Nepal",
          "Buddhist festivals in Nepal",
          "Newari festivals",
        ],
        osmTags: { event: "festival" },
        minTrustDefault: 60,
      },
      "cultural-events": {
        label: "Cultural Events",
        wikiCategories: [
          "Cultural festivals in Nepal",
          "Music festivals in Nepal",
        ],
        osmTags: { event: "cultural" },
        minTrustDefault: 55,
      },
    },
  },
};

// ─── Resolve category + optional subcategory ─────────
// Handles: "viewpoint", "mountains", "mountains/viewpoints"
export function resolveCategoryAndSubcat(input: string): {
  category: string;
  subcategory?: string;
  categoryDef: (typeof IMPORT_CATEGORIES)[string];
} | null {
  // 1. Direct top-level match  e.g. "mountains"
  if (IMPORT_CATEGORIES[input]) {
    return {
      category: input,
      subcategory: undefined,
      categoryDef: IMPORT_CATEGORIES[input],
    };
  }

  // 2. Slash-separated  e.g. "mountains/viewpoints"
  if (input.includes("/")) {
    const [cat, sub] = input.split("/");
    if (IMPORT_CATEGORIES[cat]?.subcategories[sub]) {
      return {
        category: cat,
        subcategory: sub,
        categoryDef: IMPORT_CATEGORIES[cat],
      };
    }
  }

  // 3. Subcategory key used directly  e.g. "viewpoints", "eight-thousanders"
  //    Search all categories for a matching subcategory key
  for (const [catKey, catDef] of Object.entries(IMPORT_CATEGORIES)) {
    if (catDef.subcategories[input]) {
      return {
        category: catKey,
        subcategory: input,
        categoryDef: catDef,
      };
    }
  }

  // 4. Fuzzy label match  e.g. "Viewpoint" → "viewpoint"
  const normalized = input.toLowerCase().replace(/\s+/g, "-");
  if (IMPORT_CATEGORIES[normalized]) {
    return {
      category: normalized,
      subcategory: undefined,
      categoryDef: IMPORT_CATEGORIES[normalized],
    };
  }

  return null; // No match
}
Now update discoverCandidates to use resolveCategoryAndSubcat instead of the hard crash:

// Replace the validation block at the top of discoverCandidates()
// OLD:
//   const categoryDef = IMPORT_CATEGORIES[category];
//   if (!categoryDef) {
//     yield { type: "fatal", error: `Unknown category: ${category}...` };
//     return;
//   }

// NEW — paste this in place of those lines:

  const resolved = resolveCategoryAndSubcat(category);
  if (!resolved) {
    yield {
      type: "fatal",
      error: `Unknown category: "${category}". Valid categories: ${Object.keys(IMPORT_CATEGORIES).join(", ")}. You can also use subcategory keys like "viewpoints", "eight-thousanders", or slash syntax like "mountains/viewpoints".`,
    };
    return;
  }

  // Use resolved values for the rest of the function
  const { category: resolvedCategory, subcategory: resolvedSubcat, categoryDef } = resolved;

  // Override options with resolved values so the rest of the function works correctly
  const effectiveCategory = resolvedCategory;
  const effectiveSubcategory = options.subcategory ?? resolvedSubcat;

  // ── Resolve subcategories to search ──────────────
  const subcatsToSearch = effectiveSubcategory
    ? { [effectiveSubcategory]: categoryDef.subcategories[effectiveSubcategory] }
    : categoryDef.subcategories;
And wherever category is used inside discoverCandidates after that block, replace with effectiveCategory:

// In the yield at the top:
  yield {
    type: "start",
    message: `🔍 Searching Wikipedia categories for ${categoryDef.label}…`,
  };

  // In buildCandidateFromWikiSeed calls:
  const candidate = await buildCandidateFromWikiSeed({
    title: seed.name,
    wikiLat: seed.lat,
    wikiLng: seed.lng,
    thumbnail: seed.thumbnail,
    extract: seed.extract,
    category: effectiveCategory,          // ← was: category
    subcategory: seed.subcategory,
    existingSlugs,
    existingNames,
  });
