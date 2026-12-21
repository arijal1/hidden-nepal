"use client";
import "mapbox-gl/dist/mapbox-gl.css";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface OverviewRoute {
  slug: string;
  name: string;
  difficulty: string;
  days: number | null;
  maxElevationM: number | null;
  coords: [number, number][]; // [lng, lat]
}

const NEPAL_BOUNDS: [[number, number], [number, number]] = [
  [80.0, 26.3],
  [88.3, 30.5],
];

const COLORS: Record<string, string> = {
  easy: "#2e8b57",
  moderate: "#d99a00",
  strenuous: "#d9480f",
  extreme: "#7b1fa2",
};
const LABELS: Record<string, string> = {
  easy: "Easy",
  moderate: "Moderate",
  strenuous: "Strenuous",
  extreme: "Extreme",
};
const colorOf = (d: string) => COLORS[d] ?? "#c8283c";

function boundsOf(coords: [number, number][]): [[number, number], [number, number]] {
  const lngs = coords.map((c) => c[0]);
  const lats = coords.map((c) => c[1]);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

export function TreksOverviewMap({
  routes,
  unmapped = [],
}: {
  routes: OverviewRoute[];
  unmapped?: { slug: string; name: string }[];
}) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const readyRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [useFallback, setUseFallback] = useState(!process.env.NEXT_PUBLIC_MAPBOX_TOKEN);
  const [mapNote, setMapNote] = useState<string | null>(null);

  const sel = useMemo(() => routes.find((r) => r.slug === selected) ?? null, [routes, selected]);

  // Cards elsewhere on the page can ask the map to focus a trek.
  useEffect(() => {
    const onFocus = (e: Event) => {
      const slug = (e as CustomEvent<string>).detail;
      if (routes.some((r) => r.slug === slug)) setSelected(slug);
    };
    window.addEventListener("trek:focus", onFocus);
    return () => window.removeEventListener("trek:focus", onFocus);
  }, [routes]);

  // Build the Mapbox map once.
  useEffect(() => {
    if (!mapEl.current) return;
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) {
      setUseFallback(true);
      return;
    }
    let cancelled = false;
    let loadTimer: number | undefined;
    let ro: ResizeObserver | undefined;

    import("mapbox-gl")
      .then((mod) => {
        if (cancelled || !mapEl.current) return;
        const mapboxgl: any = mod.default ?? mod;
        mapboxgl.accessToken = token;
        const map = new mapboxgl.Map({
          container: mapEl.current,
          style: "mapbox://styles/mapbox/outdoors-v12",
          bounds: NEPAL_BOUNDS,
          fitBoundsOptions: { padding: 24 },
          cooperativeGestures: true,
          attributionControl: true,
        });
        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

        map.on("load", () => {
          map.addSource("routes", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: routes.map((r) => ({
                type: "Feature",
                properties: { slug: r.slug, name: r.name, color: colorOf(r.difficulty) },
                geometry: { type: "LineString", coordinates: r.coords },
              })),
            },
          });
          map.addSource("starts", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: routes.map((r) => ({
                type: "Feature",
                properties: { slug: r.slug, name: r.name, color: colorOf(r.difficulty) },
                geometry: { type: "Point", coordinates: r.coords[0] },
              })),
            },
          });
          map.addLayer({
            id: "routes-casing",
            type: "line",
            source: "routes",
            paint: { "line-color": "#ffffff", "line-width": 6, "line-opacity": 0.9 },
            layout: { "line-cap": "round", "line-join": "round" },
          });
          map.addLayer({
            id: "routes-line",
            type: "line",
            source: "routes",
            paint: { "line-color": ["get", "color"], "line-width": 3.5 },
            layout: { "line-cap": "round", "line-join": "round" },
          });
          map.addLayer({
            id: "routes-selected",
            type: "line",
            source: "routes",
            filter: ["==", ["get", "slug"], ""],
            paint: { "line-color": ["get", "color"], "line-width": 7 },
            layout: { "line-cap": "round", "line-join": "round" },
          });
          map.addLayer({
            id: "routes-hit",
            type: "line",
            source: "routes",
            paint: { "line-color": "#000", "line-width": 18, "line-opacity": 0 },
          });
          map.addLayer({
            id: "starts-dot",
            type: "circle",
            source: "starts",
            paint: {
              "circle-radius": 6,
              "circle-color": ["get", "color"],
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 2,
            },
          });

          const pick = (e: any) => {
            const f = e.features?.[0];
            if (f?.properties?.slug) setSelected(f.properties.slug);
          };
          for (const id of ["routes-hit", "starts-dot"]) {
            map.on("click", id, pick);
            map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
            map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
          }
          readyRef.current = true;
          setReady(true);
        });
        // Only give up on the real map for fatal problems (bad token/style), not for a
        // single missed tile. A timeout covers the case where "load" never fires.
        map.on("error", (e: any) => {
          const status = e?.error?.status;
          if (!readyRef.current) setMapNote(String(e?.error?.message ?? "map error").slice(0, 120));
          if (!readyRef.current && (status === 401 || status === 403 || status === 404)) setUseFallback(true);
        });
        loadTimer = window.setTimeout(() => {
          if (!readyRef.current) {
            setMapNote((n) => n ?? "the map took too long to load (WebGL or network blocked?)");
            setUseFallback(true);
          }
        }, 8000);
        if (typeof ResizeObserver !== "undefined" && mapEl.current) {
          ro = new ResizeObserver(() => map.resize());
          ro.observe(mapEl.current);
        }
      })
      .catch((err) => { setMapNote(String(err?.message ?? "map failed to load").slice(0, 120)); setUseFallback(true); });

    return () => {
      cancelled = true;
      if (loadTimer) window.clearTimeout(loadTimer);
      ro?.disconnect();
      readyRef.current = false;
      setReady(false);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [routes]);

  // React to selection changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setFilter("routes-selected", ["==", ["get", "slug"], selected ?? ""]);
    if (sel) map.fitBounds(boundsOf(sel.coords), { padding: 70, duration: 900, maxZoom: 10 });
    else map.fitBounds(NEPAL_BOUNDS, { padding: 24, duration: 700 });
  }, [selected, sel, ready]);

  const reset = useCallback(() => setSelected(null), []);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 shadow-sm">
      <div className="relative h-[360px] sm:h-[480px] w-full">
        {(useFallback || !ready) && (
          <FallbackMap routes={routes} selected={selected} onSelect={setSelected} />
        )}
        {!useFallback && (
          <div ref={mapEl} className={`absolute inset-0 transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0 pointer-events-none"}`} />
        )}
        {useFallback && mapNote && (
          <p className="absolute right-3 top-3 z-10 max-w-[60%] rounded bg-white/90 px-2 py-1 text-[10px] text-neutral-600 shadow">
            Live map unavailable: {mapNote}
          </p>
        )}

        {/* Legend */}
        <div className="absolute left-3 bottom-3 z-10 rounded-xl bg-white/95 text-neutral-800 shadow px-3 py-2 text-xs flex flex-wrap gap-x-3 gap-y-1 max-w-[70%]">
          {Object.entries(LABELS).map(([k, label]) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[k] }} />
              {label}
            </span>
          ))}
        </div>

        {sel && (
          <button
            type="button"
            onClick={reset}
            className="absolute right-3 bottom-3 z-10 rounded-full bg-white/95 text-neutral-800 shadow px-3 py-1.5 text-xs font-medium hover:bg-white"
          >
            Show all Nepal
          </button>
        )}

        {/* Selected trek card */}
        {sel && (
          <div className="absolute left-3 right-3 sm:right-auto sm:w-72 top-3 z-10 rounded-xl bg-white text-neutral-900 shadow-lg p-4">
            <p className="text-[10px] uppercase tracking-widest" style={{ color: colorOf(sel.difficulty) }}>
              {LABELS[sel.difficulty] ?? sel.difficulty}
            </p>
            <p className="font-semibold text-base leading-snug mt-0.5">{sel.name}</p>
            <p className="text-xs text-neutral-600 mt-1">
              {sel.days ? `${sel.days} days` : ""}
              {sel.days && sel.maxElevationM ? " · " : ""}
              {sel.maxElevationM ? `up to ${sel.maxElevationM.toLocaleString("en-US")} m` : ""}
            </p>
            <Link
              href={`/treks/${sel.slug}`}
              className="mt-3 inline-block text-sm font-medium text-[#c8283c] hover:underline"
            >
              View trek →
            </Link>
          </div>
        )}
      </div>

      {/* Route chips: a keyboard and touch friendly way to pick a trek */}
      <div className="flex gap-2 overflow-x-auto px-3 py-3 border-t border-neutral-200 bg-white">
        {routes.map((r) => (
          <button
            key={r.slug}
            type="button"
            onClick={() => setSelected(r.slug === selected ? null : r.slug)}
            aria-pressed={r.slug === selected}
            className={`shrink-0 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              r.slug === selected
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-500"
            }`}
          >
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: colorOf(r.difficulty) }} />
            {r.name.replace(/ Trek$/, "")}
          </button>
        ))}
      </div>
      {unmapped.length > 0 && (
        <p className="px-4 pb-3 bg-white text-[11px] text-neutral-500">
          Route lines not yet mapped: {unmapped.map((u) => u.name.replace(/ Trek$/, "")).join(", ")}.
        </p>
      )}
    </div>
  );
}

/** Schematic fallback used when the map tiles are unavailable. */
function FallbackMap({
  routes,
  selected,
  onSelect,
}: {
  routes: OverviewRoute[];
  selected: string | null;
  onSelect: (s: string | null) => void;
}) {
  const [[w0, s0], [e0, n0]] = NEPAL_BOUNDS;
  const W = 830;
  const H = 420;
  const x = (lng: number) => ((lng - w0) / (e0 - w0)) * W;
  const y = (lat: number) => H - ((lat - s0) / (n0 - s0)) * H;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full bg-[#e3ece3]" role="img" aria-label="Schematic map of trek routes in Nepal">
      <text x={12} y={22} fontSize={12} fill="#4b5563">Schematic view of Nepal (west to east). Tap a route.</text>
      {[81, 82, 83, 84, 85, 86, 87, 88].map((g) => (
        <line key={g} x1={x(g)} x2={x(g)} y1={0} y2={H} stroke="#b9c8b9" strokeWidth={1} />
      ))}
      {[27, 28, 29, 30].map((g) => (
        <line key={g} y1={y(g)} y2={y(g)} x1={0} x2={W} stroke="#b9c8b9" strokeWidth={1} />
      ))}
      {routes.map((r) => {
        const pts = r.coords.map((c) => `${x(c[0])},${y(c[1])}`).join(" ");
        const on = r.slug === selected;
        return (
          <g key={r.slug} onClick={() => onSelect(r.slug)} style={{ cursor: "pointer" }}>
            <polyline points={pts} fill="none" stroke="transparent" strokeWidth={16} />
            <polyline points={pts} fill="none" stroke={colorOf(r.difficulty)} strokeWidth={on ? 5 : 3} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={x(r.coords[0][0])} cy={y(r.coords[0][1])} r={5} fill={colorOf(r.difficulty)} stroke="#fff" strokeWidth={2} />
            <text x={x(r.coords[0][0]) + 8} y={y(r.coords[0][1]) + 4} fontSize={11} fill="#1f2937" stroke="#fff" strokeWidth={3} paintOrder="stroke">{r.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
