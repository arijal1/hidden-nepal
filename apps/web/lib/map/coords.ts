// Parse a PostGIS geography value (GeoJSON object or WKB hex string) into lng/lat.
export function parseGeo(geo: any): { lng: number; lat: number } | null {
  if (!geo) return null;
  if (typeof geo === "object" && Array.isArray(geo.coordinates)) {
    const [lng, lat] = geo.coordinates;
    return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : null;
  }
  if (typeof geo === "string" && geo.length >= 50) {
    try {
      const hex = geo.slice(18);
      const bytes = new Uint8Array(hex.length / 2);
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
      const view = new DataView(bytes.buffer);
      const lng = view.getFloat64(0, true);
      const lat = view.getFloat64(8, true);
      return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : null;
    } catch {
      return null;
    }
  }
  return null;
}
