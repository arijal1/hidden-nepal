// lib/discovery/province-resolver.ts
// Resolve Nepal province from lat/lng coordinates using bounding boxes + Mapbox fallback

type ProvinceBox = {
  name: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
};

// Approximate bounding boxes for Nepal's 7 provinces.
// Order matters — checked first to last; smaller/more-specific boxes first.
const PROVINCE_BOXES: ProvinceBox[] = [
  // Karnali (largest, north-west mid)
  { name: "Karnali", minLat: 28.5, maxLat: 30.5, minLng: 81.0, maxLng: 83.5 },
  // Sudurpashchim (far west)
  { name: "Sudurpashchim", minLat: 28.0, maxLat: 30.6, minLng: 79.8, maxLng: 81.5 },
  // Gandaki (central west, Pokhara region)
  { name: "Gandaki", minLat: 27.4, maxLat: 29.4, minLng: 82.9, maxLng: 85.2 },
  // Bagmati (Kathmandu valley + central)
  { name: "Bagmati", minLat: 27.0, maxLat: 28.5, minLng: 84.5, maxLng: 86.3 },
  // Koshi (east, includes Everest region)
  { name: "Koshi", minLat: 26.4, maxLat: 28.3, minLng: 86.0, maxLng: 88.3 },
  // Madhesh (south central, Terai)
  { name: "Madhesh", minLat: 26.3, maxLat: 27.4, minLng: 84.6, maxLng: 87.3 },
  // Lumbini (south west, Terai)
  { name: "Lumbini", minLat: 27.0, maxLat: 28.5, minLng: 81.3, maxLng: 84.6 },
];

/**
 * Quick bbox-based province lookup. ~85% accurate, no API call.
 * Returns null if no box matches (rare; coords likely outside Nepal).
 */
export function resolveProvinceByBoundingBox(lat: number, lng: number): string | null {
  for (const box of PROVINCE_BOXES) {
    if (lat >= box.minLat && lat <= box.maxLat && lng >= box.minLng && lng <= box.maxLng) {
      return box.name;
    }
  }
  return null;
}

/**
 * Mapbox reverse geocoding for province (more accurate but uses API quota).
 */
export async function resolveProvinceByMapbox(lat: number, lng: number): Promise<string | null> {
  const token = process.env.MAPBOX_TOKEN ?? process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return null;

  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?country=np&types=region&access_token=${token}`;
    const r = await fetch(url, { next: { revalidate: 86400 } });
    if (!r.ok) return null;
    const data = await r.json();
    const feature = data.features?.[0];
    if (!feature) return null;
    const text = feature.text_en ?? feature.text ?? "";

    // Normalize Mapbox's province naming to our standard
    const mappings: Record<string, string> = {
      "Province No. 1": "Koshi",
      "Province 1": "Koshi",
      "Eastern": "Koshi",
      "Koshi Pradesh": "Koshi",
      "Madhesh Pradesh": "Madhesh",
      "Bagmati Province": "Bagmati",
      "Bagmati Pradesh": "Bagmati",
      "Gandaki Province": "Gandaki",
      "Gandaki Pradesh": "Gandaki",
      "Lumbini Pradesh": "Lumbini",
      "Karnali Pradesh": "Karnali",
      "Sudurpashchim Pradesh": "Sudurpashchim",
      "Sudur Paschim": "Sudurpashchim",
      "Far-Western": "Sudurpashchim",
    };

    if (mappings[text]) return mappings[text];
    const partial = Object.keys(mappings).find((k) => text.includes(k.split(" ")[0]));
    return partial ? mappings[partial] : null;
  } catch {
    return null;
  }
}

/**
 * Best-effort province resolver — bbox first, Mapbox fallback.
 */
export async function resolveProvince(lat: number, lng: number): Promise<string> {
  const bbox = resolveProvinceByBoundingBox(lat, lng);
  if (bbox) return bbox;
  const mapbox = await resolveProvinceByMapbox(lat, lng);
  return mapbox ?? "Bagmati"; // last-resort default
}
