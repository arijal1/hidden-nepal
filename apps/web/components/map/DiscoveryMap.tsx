"use client";
import "mapbox-gl/dist/mapbox-gl.css";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { LayoutGrid, Droplets, Footprints, Sparkles, Building2, Landmark, Mountain, Compass, Box, Map as MapIcon, RotateCcw, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { MapMarkerData } from "@/types";
import { MapSearchBar } from "./MapSearchBar";

interface DiscoveryMapProps {
  markers: MapMarkerData[];
  height?: number;
  showFilters?: boolean;
}

const CATEGORIES: { value: string; label: string; Icon: LucideIcon }[] = [
  { value: "all", label: "All", Icon: LayoutGrid },
  { value: "lake", label: "Lakes", Icon: Droplets },
  { value: "trek", label: "Treks", Icon: Footprints },
  { value: "hidden_gem", label: "Hidden Gems", Icon: Sparkles },
  { value: "city", label: "Cities", Icon: Building2 },
  { value: "cultural", label: "Cultural", Icon: Landmark },
  { value: "viewpoint", label: "Viewpoints", Icon: Mountain },
  { value: "adventure", label: "Adventures", Icon: Compass },
];

const TYPE_COLORS: Record<string, string> = {
  hidden_gem: "#f2b33d",
  lake: "#7dd3fc",
  trek: "#ff7b7b",
  adventure: "#c084fc",
  festival: "#f472b6",
  city: "#cbd5e1",
  cultural: "#c4b5fd",
  viewpoint: "#60a5fa",
};
const DEFAULT_COLOR = "#ff7b7b";

export function DiscoveryMap({
  markers,
  height = 600,
  showFilters = true,
}: DiscoveryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const popupRef = useRef<any>(null);
  const openPopupRef = useRef<((c: [number, number], p: any) => void) | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(!process.env.NEXT_PUBLIC_MAPBOX_TOKEN);
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedMarker, setSelectedMarker] = useState<MapMarkerData | null>(null);

  // Filter markers
  const filtered = useMemo(
    () => markers.filter((m) => activeFilter === "all" || m.type === activeFilter),
    [markers, activeFilter]
  );

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || !process.env.NEXT_PUBLIC_MAPBOX_TOKEN) return;

    let mapboxgl: any;

    import("mapbox-gl").then((module) => {
      mapboxgl = module.default ?? module;
      mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

      // Phones: flat map, no 3D terrain (saves memory/battery), and two-finger
      // gestures so the page can still scroll past the map.
      const small = window.matchMedia("(max-width: 1023px)").matches;
      let map: any;
      try {
        map = new mapboxgl.Map({
          container: mapContainerRef.current!,
          style: "mapbox://styles/mapbox/dark-v11",
          center: [84.124, 28.394], // Nepal center
          zoom: small ? 5.6 : 6.8,
          pitch: small ? 0 : 45,
          bearing: 0,
          antialias: !small,
          cooperativeGestures: small,
        });
      } catch {
        setFailed(true);
        return;
      }

      mapRef.current = map;
      map.on("error", () => { if (!map.loaded()) setFailed(true); });

      map.on("load", () => {

        // ── 3D Terrain ──────────────────────────────
        if (!small) {
          map.addSource("mapbox-dem", {
            type: "raster-dem",
            url: "mapbox://mapbox.mapbox-terrain-dem-v1",
            tileSize: 512,
            maxzoom: 14,
          });
          map.setTerrain({ source: "mapbox-dem", exaggeration: 1.8 });
        }

        // ── Sky layer ────────────────────────────────
        map.addLayer({
          id: "sky",
          type: "sky",
          paint: {
            "sky-type": "atmosphere",
            "sky-atmosphere-sun": [0.0, 90.0],
            "sky-atmosphere-sun-intensity": 15,
          },
        });

        // ── Add marker source ────────────────────────
        map.addSource("destinations", {
          type: "geojson",
          data: buildGeoJSON(markers),
          cluster: true,
          clusterMaxZoom: 10,
          clusterRadius: 50,
        });

        // ── Cluster circles ──────────────────────────
        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "destinations",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": [
              "step", ["get", "point_count"],
              "#c8283c", 5,
              "#e0602a", 10,
              "#f2b33d",
            ],
            "circle-radius": [
              "step", ["get", "point_count"],
              20, 5, 28, 10, 36,
            ],
            "circle-opacity": 0.85,
            "circle-stroke-width": 2,
            "circle-stroke-color": "rgba(255,255,255,0.7)",
          },
        });

        // ── Cluster count labels ─────────────────────
        map.addLayer({
          id: "cluster-count",
          type: "symbol",
          source: "destinations",
          filter: ["has", "point_count"],
          layout: {
            "text-field": "{point_count_abbreviated}",
            "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
            "text-size": 13,
          },
          paint: { "text-color": ["step", ["get", "point_count"], "#fff", 10, "#14161a"] },
        });

        // ── Individual markers ───────────────────────
        map.addLayer({
          id: "unclustered-point",
          type: "circle",
          source: "destinations",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": [
              "match", ["get", "markerType"],
              "hidden_gem", "#f2b33d",
              "lake", "#7dd3fc",
              "trek", "#ff7b7b",
              "adventure", "#c084fc",
              "festival", "#f472b6",
              "city", "#cbd5e1",
              "cultural", "#c4b5fd",
              "viewpoint", "#60a5fa",
              "#ff7b7b",
            ],
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 7,
              12, 11,
            ],
            "circle-stroke-width": 2,
            "circle-stroke-color": "rgba(255,255,255,0.8)",
            "circle-opacity": 0.9,
          },
        });

        // ── Marker labels ────────────────────────────
        map.addLayer({
          id: "point-labels",
          type: "symbol",
          source: "destinations",
          filter: ["!", ["has", "point_count"]],
          layout: {
            "text-field": ["get", "name"],
            "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
            "text-size": 11,
            "text-offset": [0, 1.2],
            "text-anchor": "top",
            "text-optional": true,
            "text-allow-overlap": false,
          },
          paint: {
            "text-color": "#fff",
            "text-halo-color": "rgba(15,18,23,0.9)",
            "text-halo-width": 1.5,
            "text-opacity": ["interpolate", ["linear"], ["zoom"], 8, 0, 10, 1],
          },
        });

        // ── Cluster click → zoom in ──────────────────
        map.on("click", "clusters", (e: any) => {
          const features = map.queryRenderedFeatures(e.point, { layers: ["clusters"] });
          const clusterId = features[0].properties.cluster_id;
          (map.getSource("destinations") as any).getClusterExpansionZoom(
            clusterId,
            (err: any, zoom: number) => {
              if (err) return;
              map.easeTo({ center: features[0].geometry.coordinates, zoom });
            }
          );
        });

        // ── Individual marker click → popup ──────────
        const openPopup = (coordinates: [number, number], props: any) => {
          if (popupRef.current) popupRef.current.remove();
          popupRef.current = new mapboxgl.Popup({
            offset: 20,
            closeButton: true,
            maxWidth: "300px",
            className: "hidden-nepal-popup",
          })
            .setLngLat(coordinates)
            .setHTML(buildPopupHTML(props))
            .addTo(map);
        };
        openPopupRef.current = openPopup;

        map.on("click", "unclustered-point", (e: any) => {
          const feature = e.features?.[0];
          if (!feature) return;
          openPopup(feature.geometry.coordinates, feature.properties);
          setActiveId(feature.properties.id);
        });

        // ── Cursor changes ───────────────────────────
        map.on("mouseenter", "clusters", () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", "clusters", () => { map.getCanvas().style.cursor = ""; });
        map.on("mouseenter", "unclustered-point", () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", "unclustered-point", () => { map.getCanvas().style.cursor = ""; });

        setLoaded(true);
      });
    });

    return () => {
      mapRef.current?.remove();
    };
  }, []);

  // Update source data when filter changes
  useEffect(() => {
    if (!mapRef.current || !loaded) return;
    const source = mapRef.current.getSource("destinations") as any;
    if (source) source.setData(buildGeoJSON(filtered));
  }, [filtered, loaded]);

  const handleFilter = useCallback((cat: string) => {
    setActiveFilter(cat);
  }, []);

  const focusMarker = useCallback((m: MapMarkerData) => {
    const map = mapRef.current;
    if (!map || !m.coordinates) return;
    setActiveId(m.id);
    map.flyTo({ center: [m.coordinates.lng, m.coordinates.lat], zoom: 11, pitch: 50, speed: 1.2, essential: true });
    openPopupRef.current?.([m.coordinates.lng, m.coordinates.lat], {
      id: m.id, name: m.label, slug: m.slug, markerType: m.type, coverImageUrl: m.coverImageUrl ?? "",
    });
  }, []);

  const listItems = filtered.filter((m) => m.coordinates && m.coordinates.lng != null && m.coordinates.lat != null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] border-2 border-white/25 rounded-sm overflow-hidden bg-base-950" style={{ ["--map-h" as any]: `${height}px` }}>
      {/* List panel (synced with filters and map) */}
      <aside className="order-2 lg:order-1 flex flex-col border-t-2 lg:border-t-0 lg:border-r-2 border-white/25 h-[360px] lg:h-[var(--map-h)]">
        <div className="px-4 py-3 border-b border-white/20 flex items-baseline justify-between">
          <p className="text-white text-xs font-semibold uppercase tracking-[0.16em]">{listItems.length} places</p>
          <p className="text-white/70 text-xs">{activeFilter === "all" ? "All categories" : CATEGORIES.find((c) => c.value === activeFilter)?.label}</p>
        </div>
        <ul className="flex-1 overflow-y-auto divide-y divide-white/10">
          {listItems.map((m) => {
            const color = TYPE_COLORS[m.type as string] ?? DEFAULT_COLOR;
            const on = activeId === m.id;
            return (
              <li key={m.id}>
                <button
                  onClick={() => focusMarker(m)}
                  className={`w-full text-left flex items-center gap-3 px-4 py-3 transition-colors ${on ? "bg-white/10 border-l-4 border-brand-400 pl-3" : "hover:bg-white/[0.06] border-l-4 border-transparent pl-3"}`}
                >
                  <span className="w-2.5 h-2.5 shrink-0 rounded-full" style={{ background: color }} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-white text-sm font-semibold truncate">{m.label}</span>
                    <span className="block text-white/70 text-xs capitalize">{String(m.type).replace("_", " ")}</span>
                  </span>
                  <ArrowUpRight size={16} strokeWidth={1.75} className="text-white/60 shrink-0" />
                </button>
              </li>
            );
          })}
          {listItems.length === 0 && <li className="px-4 py-6 text-white/75 text-sm">Nothing in this category yet.</li>}
        </ul>
      </aside>

      {/* Map */}
      <div className="order-1 lg:order-2 relative h-[460px] lg:h-[var(--map-h)]">
        {failed && !loaded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-base-950 px-6 text-center">
            <p className="text-white/80 text-sm">The map could not load on this device. Pick a place from the list below instead.</p>
          </div>
        )}
        {!loaded && !failed && (
          <div className="absolute inset-0 skeleton flex items-center justify-center z-10">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-white/20 border-t-brand-400 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-white/75 text-sm">Loading map…</p>
            </div>
          </div>
        )}

        <div ref={mapContainerRef} className="w-full h-full" />

        <MapSearchBar
          onSelect={(lat, lng) => {
            mapRef.current?.flyTo({ center: [lng, lat], zoom: 11, pitch: 50, speed: 1.2, essential: true });
          }}
        />

        {showFilters && (
          <div className="absolute top-4 left-4 right-16 z-10 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
            {CATEGORIES.map(({ value, label, Icon }) => (
              <button
                key={value}
                onClick={() => { setActiveFilter(value); setActiveId(null); popupRef.current?.remove(); }}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider transition-colors duration-200 ${
                  activeFilter === value
                    ? "bg-brand-500 text-white border border-brand-400"
                    : "bg-base-950/90 text-white/90 hover:text-white hover:bg-base-900 border border-white/30"
                }`}
              >
                <Icon size={14} strokeWidth={1.9} />
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="absolute top-4 right-4 flex flex-col gap-1.5 z-10">
          {[
            { t: "3D view", I: Box, f: () => mapRef.current?.easeTo({ pitch: 45, bearing: 0 }) },
            { t: "Top view", I: MapIcon, f: () => mapRef.current?.easeTo({ pitch: 0, bearing: 0 }) },
            { t: "Reset", I: RotateCcw, f: () => mapRef.current?.easeTo({ center: [84.124, 28.394], zoom: 6.8, pitch: 45, bearing: 0 }) },
          ].map(({ t, I, f }) => (
            <button key={t} onClick={f} title={t} aria-label={t}
              className="w-9 h-9 flex items-center justify-center rounded-sm bg-base-950/90 border border-white/30 text-white/90 hover:text-white hover:bg-base-900 transition-colors">
              <I size={17} strokeWidth={1.9} />
            </button>
          ))}
        </div>

        <div className="absolute bottom-4 left-4 bg-base-950/90 border border-white/30 rounded-sm px-3 py-2 text-xs font-semibold tracking-wide text-white/90 z-10">
          {filtered.length} places · tap a marker or pick from the list
        </div>

        <style>{`
          .hidden-nepal-popup .mapboxgl-popup-content {
            background: #171b22 !important;
            border: 2px solid rgba(255,255,255,0.35) !important;
            border-top: 4px solid #c8283c !important;
            border-radius: 2px !important;
            padding: 0 !important;
            overflow: hidden !important;
            box-shadow: 0 20px 60px rgba(0,0,0,0.7) !important;
          }
          .hidden-nepal-popup .mapboxgl-popup-tip { display: none !important; }
          .hidden-nepal-popup .mapboxgl-popup-close-button {
            color: #fff !important; font-size: 20px !important; padding: 6px 10px !important; right: 2px !important; top: 2px !important;
            background: rgba(15,18,23,0.7) !important; border-radius: 2px !important;
          }
          .hidden-nepal-popup .mapboxgl-popup-close-button:hover { background: #c8283c !important; }
        `}</style>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────

function buildGeoJSON(markers: MapMarkerData[]) {
  return {
    type: "FeatureCollection" as const,
    features: markers
      .filter((m) => m.coordinates && m.coordinates.lng != null && m.coordinates.lat != null)
      .map((m) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [m.coordinates.lng, m.coordinates.lat],
      },
      properties: {
        id: m.id,
        name: m.label,
        slug: m.slug,
        markerType: m.type,
        coverImageUrl: m.coverImageUrl ?? "",
      },
    })),
  };
}

function buildPopupHTML(props: any): string {
  const color = TYPE_COLORS[props.markerType] ?? DEFAULT_COLOR;
  const typeLabel = String(props.markerType ?? "destination").replace("_", " ");
  const esc = (v: any) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
  const name = esc(props.name);
  const slug = encodeURIComponent(props.slug ?? "");

  return `
    <div style="font-family:var(--font-fira),system-ui,sans-serif; min-width:250px;">
      ${props.coverImageUrl ? `
        <div style="height:120px;overflow:hidden;">
          <img src="${esc(props.coverImageUrl)}" alt="${name}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
      ` : `<div style="height:6px;background:${color};"></div>`}
      <div style="padding:14px 16px 16px;">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
          <span style="border:1px solid ${color};color:${color};font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;padding:2px 8px;border-radius:2px;">
            ${esc(typeLabel)}
          </span>
        </div>
        <h3 style="color:#fff;font-family:var(--font-lora),serif;font-size:19px;font-weight:700;margin:0 0 4px;line-height:1.2;">${name}</h3>
        <div style="display:flex;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.2);">
          <a href="/destinations/${slug}"
            style="flex:1;padding:9px;border-radius:2px;background:#c8283c;color:#fff;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;text-align:center;text-decoration:none;display:block;">
            Explore →
          </a>
          <button aria-label="Save"
            onclick="window.dispatchEvent(new CustomEvent('save-destination', {detail:'${slug}'}))"
            style="padding:8px 11px;border-radius:2px;background:transparent;border:1px solid rgba(255,255,255,0.45);color:#fff;cursor:pointer;display:flex;align-items:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>
        </div>
      </div>
    </div>
  `;
}
