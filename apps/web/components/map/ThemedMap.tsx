"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export interface ThemedItem {
  id: string;
  label: string;
  sub?: string;
  href: string;
  group: string;
  glyph: string;
}
export interface ThemedPoint { lng: number; lat: number; item: ThemedItem }
export interface ThemedGroup { key: string; label: string; glyph: string; color: string }
export interface ThemedMapView {
  key: string;
  label: string;
  bounds: [[number, number], [number, number]];
  filterToBounds?: boolean;
}

interface Place { key: string; lng: number; lat: number; items: ThemedItem[] }

const NEPAL_BOUNDS: [[number, number], [number, number]] = [[80.0, 26.3], [88.3, 30.5]];

function inBounds(p: { lng: number; lat: number }, b: [[number, number], [number, number]]): boolean {
  return p.lng >= b[0][0] && p.lng <= b[1][0] && p.lat >= b[0][1] && p.lat <= b[1][1];
}

function Badge({ place, color, selected, onClick, style }: {
  place: Place; color: string; selected: boolean; onClick: () => void; style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={place.items.map((i) => i.label).join(", ")}
      style={{ borderColor: color, ...style }}
      className={`absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-white text-xl shadow-md transition-transform ${selected ? "scale-125 z-20" : "hover:scale-110 z-10"}`}
    >
      <span aria-hidden>{place.items[0].glyph}</span>
      {place.items.length > 1 && (
        <span style={{ background: "#1f2937", color: "#fff" }} className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold">
          {place.items.length}
        </span>
      )}
    </button>
  );
}

export function ThemedMap({
  points, groups, noun = "place", emptyNote, views, initialView,
}: {
  points: ThemedPoint[];
  groups: ThemedGroup[];
  noun?: string;
  emptyNote?: string;
  views?: ThemedMapView[];
  initialView?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const mbRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const readyRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [useFallback, setUseFallback] = useState(!process.env.NEXT_PUBLIC_MAPBOX_TOKEN);
  const [note, setNote] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [activeViewKey, setActiveViewKey] = useState<string | null>(initialView ?? views?.[0]?.key ?? null);

  const activeView = useMemo(
    () => (views && views.length > 0 ? views.find((v) => v.key === activeViewKey) ?? views[0] : null),
    [views, activeViewKey]
  );
  const currentBounds = activeView?.bounds ?? NEPAL_BOUNDS;
  const boundsRef = useRef(currentBounds);
  boundsRef.current = currentBounds;

  const groupMap = useMemo(() => Object.fromEntries(groups.map((g) => [g.key, g])), [groups]);

  const scopedPoints = useMemo(
    () => (activeView?.filterToBounds ? points.filter((p) => inBounds(p, activeView.bounds)) : points),
    [points, activeView]
  );

  const viewCounts = useMemo(() => {
    if (!views) return {};
    const c: Record<string, number> = {};
    for (const v of views) {
      c[v.key] = v.filterToBounds ? points.filter((p) => inBounds(p, v.bounds)).length : points.length;
    }
    return c;
  }, [points, views]);

  const places = useMemo<Place[]>(() => {
    const by = new Map<string, Place>();
    for (const p of scopedPoints) {
      if (filter !== "all" && p.item.group !== filter) continue;
      const key = `${p.lng.toFixed(3)},${p.lat.toFixed(3)}`;
      const ex = by.get(key);
      if (ex) ex.items.push(p.item);
      else by.set(key, { key, lng: p.lng, lat: p.lat, items: [p.item] });
    }
    return Array.from(by.values());
  }, [scopedPoints, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of scopedPoints) c[p.item.group] = (c[p.item.group] ?? 0) + 1;
    return c;
  }, [scopedPoints]);

  const selected = places.find((p) => p.key === selectedKey) ?? null;
  const colorOf = (p: Place) => groupMap[p.items[0].group]?.color ?? "#c8283c";

  const switchView = (v: ThemedMapView) => {
    setActiveViewKey(v.key);
    setSelectedKey(null);
    const map = mapRef.current;
    if (map && readyRef.current) {
      (map as any).__touched = false;
      map.fitBounds(v.bounds, { padding: 28, duration: 600 });
    }
  };

  // Start loading the map only when it is near the viewport.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { setVisible(true); io.disconnect(); }
    }, { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Build the map once.
  useEffect(() => {
    if (!visible || !mapEl.current) return;
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) { setUseFallback(true); return; }
    let cancelled = false;
    let timer: number | undefined;
    let ro: ResizeObserver | undefined;

    import("mapbox-gl")
      .then((mod) => {
        if (cancelled || !mapEl.current) return;
        const mapboxgl: any = mod.default ?? mod;
        mbRef.current = mapboxgl;
        mapboxgl.accessToken = token;
        const map = new mapboxgl.Map({
          container: mapEl.current,
          style: "mapbox://styles/mapbox/outdoors-v12",
          bounds: boundsRef.current,
          fitBoundsOptions: { padding: 28 },
          cooperativeGestures: true,
        });
        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
        // Keep the active view framed until the visitor moves the map themselves, even if the container
        // was still settling (zero or changing size) when the map was first built.
        const frame = () => { if (!map.__touched) { map.resize(); map.fitBounds(boundsRef.current, { padding: 28, animate: false }); } };
        map.on("dragstart", () => { map.__touched = true; });
        map.on("zoomstart", (e: any) => { if (e?.originalEvent) map.__touched = true; });
        map.on("load", () => { frame(); readyRef.current = true; setReady(true); });
        map.on("error", (e: any) => {
          const status = e?.error?.status;
          if (!readyRef.current) setNote(String(e?.error?.message ?? "map error").slice(0, 120));
          if (!readyRef.current && (status === 401 || status === 403 || status === 404)) setUseFallback(true);
        });
        timer = window.setTimeout(() => { if (!readyRef.current) setUseFallback(true); }, 8000);
        if (typeof ResizeObserver !== "undefined") {
          ro = new ResizeObserver(() => { if (readyRef.current) frame(); else map.resize(); });
          ro.observe(mapEl.current);
        }
      })
      .catch((err) => { setNote(String(err?.message ?? "map failed to load").slice(0, 120)); setUseFallback(true); });

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      ro?.disconnect();
      readyRef.current = false;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [visible]);

  // Draw markers on the live map.
  useEffect(() => {
    const map = mapRef.current, mb = mbRef.current;
    if (!map || !mb || !ready) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = places.map((pl) => {
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", pl.items.map((i) => i.label).join(", "));
      el.style.cssText = `width:40px;height:40px;border-radius:9999px;background:#fff;border:2px solid ${colorOf(pl)};box-shadow:0 2px 6px rgba(0,0,0,.3);font-size:20px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0`;
      el.textContent = pl.items[0].glyph;
      if (pl.items.length > 1) {
        const b = document.createElement("span");
        b.textContent = String(pl.items.length);
        b.style.cssText = "position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 4px;border-radius:9999px;background:#1f2937;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center";
        el.appendChild(b);
      }
      el.addEventListener("click", (ev) => { ev.stopPropagation(); setSelectedKey(pl.key); });
      return new mb.Marker({ element: el }).setLngLat([pl.lng, pl.lat]).addTo(map);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, ready]);

  // Zoom to the selected place on the live map.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selected) return;
    (map as any).__touched = true;
    const minZoom = activeView?.filterToBounds
      ? (selected.items.length > 1 ? 13.5 : 12.5)
      : (selected.items.length > 1 ? 10.5 : 8);
    map.flyTo({ center: [selected.lng, selected.lat], zoom: Math.max(map.getZoom(), minZoom), speed: 1.2 });
  }, [selected, ready, activeView]);

  const showSketch = useFallback || !ready;

  return (
    <div ref={wrapRef} className="rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 shadow-sm">
      <div className="relative h-[380px] sm:h-[500px] w-full">
        {showSketch && (
          <div className="absolute inset-0 bg-[#eef2ee]">
            <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(#cfd8cf 1px,transparent 1px),linear-gradient(90deg,#cfd8cf 1px,transparent 1px)", backgroundSize: "12.5% 25%" }} />
            <p className={`absolute left-3 ${views && views.length > 1 ? "bottom-3" : "top-3"} text-[11px] uppercase tracking-widest text-neutral-500`}>
              {activeView?.label ?? "Nepal"} · schematic
            </p>
            {places.map((pl) => (
              <Badge
                key={pl.key}
                place={pl}
                color={colorOf(pl)}
                selected={pl.key === selectedKey}
                onClick={() => setSelectedKey(pl.key)}
                style={{
                  left: `${((pl.lng - currentBounds[0][0]) / (currentBounds[1][0] - currentBounds[0][0])) * 100}%`,
                  top: `${((currentBounds[1][1] - pl.lat) / (currentBounds[1][1] - currentBounds[0][1])) * 100}%`,
                }}
              />
            ))}
          </div>
        )}
        {!useFallback && (
          <div ref={mapEl} className={`absolute inset-0 transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0 pointer-events-none"}`} />
        )}
        {views && views.length > 1 && (
          <div
            role="group"
            aria-label="Map region view"
            className="absolute left-3 top-3 z-20 flex items-center gap-1 rounded-full bg-white/95 p-1 shadow-md ring-1 ring-black/10"
          >
            {views.map((v) => {
              const active = activeView?.key === v.key;
              return (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => switchView(v)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors"
                  style={{
                    background: active ? "#161b22" : "transparent",
                    color: active ? "#ffffff" : "#374151",
                  }}
                >
                  {v.label}
                  <span style={{ opacity: active ? 0.75 : 0.6 }}>{viewCounts[v.key] ?? 0}</span>
                </button>
              );
            })}
          </div>
        )}
        {useFallback && note && (
          <p className="absolute right-3 top-3 z-30 max-w-[60%] rounded bg-white/90 px-2 py-1 text-[10px] text-neutral-600 shadow">Live map unavailable: {note}</p>
        )}

        {places.length === 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center text-sm text-neutral-600">
            {emptyNote ?? `No ${noun}s with a map location yet.`}
          </div>
        )}

        {selected && (
          <div className="absolute inset-x-3 bottom-3 z-30 max-h-[55%] overflow-y-auto rounded-xl bg-white text-neutral-800 shadow-lg ring-1 ring-black/5 sm:inset-x-auto sm:right-3 sm:w-80">
            <div className="flex items-center justify-between px-4 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">
                {selected.items.length} {noun}{selected.items.length > 1 ? "s" : ""} here
              </p>
              <button type="button" onClick={() => setSelectedKey(null)} aria-label="Close" className="text-neutral-500 hover:text-neutral-800 text-lg leading-none">×</button>
            </div>
            <ul className="divide-y divide-neutral-100 px-2 pb-2">
              {selected.items.map((it) => (
                <li key={it.id}>
                  <Link href={it.href} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-neutral-50">
                    <span className="text-2xl" aria-hidden>{it.glyph}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{it.label}</span>
                      {it.sub && <span className="block truncate text-xs text-neutral-500">{it.sub}</span>}
                    </span>
                    <span className="text-neutral-400" aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {groups.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-t border-neutral-200 bg-white px-3 py-3 [scrollbar-width:none]">
          {[{ key: "all", label: "All", glyph: "", color: "#6b7280" } as ThemedGroup, ...groups.filter((g) => counts[g.key])].map((g) => {
            const active = filter === g.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => { setFilter(g.key); setSelectedKey(null); }}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${active ? "border-neutral-800 bg-neutral-800" : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500"}`}
                style={active ? { color: "#fff" } : undefined}
              >
                {g.glyph && <span aria-hidden>{g.glyph}</span>}
                {g.label}
                <span className="opacity-60">{g.key === "all" ? scopedPoints.length : counts[g.key]}</span>
              </button>
            );
          })}
        </div>
      )}

      <ul className="max-h-64 divide-y divide-neutral-100 overflow-y-auto border-t border-neutral-200 bg-white" aria-label="Places on the map">
        {places.map((pl) => (
          <li key={pl.key}>
            <button
              type="button"
              onClick={() => { setSelectedKey(pl.key); wrapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm ${pl.key === selectedKey ? "bg-neutral-100" : "hover:bg-neutral-50"}`}
              style={{ color: "#1f2937" }}
            >
              <span aria-hidden className="text-lg">{pl.items[0].glyph}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{pl.items.map((it) => it.label).join(", ")}</span>
                {pl.items.length === 1 && pl.items[0].sub && <span className="block truncate text-xs" style={{ color: "#6b7280" }}>{pl.items[0].sub}</span>}
              </span>
              <span aria-hidden style={{ color: "#9ca3af" }}>›</span>
            </button>
          </li>
        ))}
        {places.length === 0 && <li className="px-4 py-3 text-sm" style={{ color: "#6b7280" }}>Nothing in this group yet.</li>}
      </ul>
    </div>
  );
}
