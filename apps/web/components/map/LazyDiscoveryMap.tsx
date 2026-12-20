"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";

const DiscoveryMap = dynamic(
  () => import("./DiscoveryMap").then((m) => m.DiscoveryMap),
  { ssr: false }
);

type Props = ComponentProps<typeof DiscoveryMap>;

/**
 * Defers the heavy map (mapbox-gl ~1.5 MB + tiles) until the user scrolls near it,
 * so the rest of the page loads and becomes interactive first.
 */
export function LazyDiscoveryMap(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setShow(true); return; }
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) { setShow(true); io.disconnect(); } },
      { rootMargin: "300px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ minHeight: show ? undefined : 460 }}>
      {show ? (
        <DiscoveryMap {...props} />
      ) : (
        <div className="skeleton flex h-[460px] items-center justify-center border-2 border-white/25 rounded-sm">
          <p className="text-white/75 text-sm">Loading map…</p>
        </div>
      )}
    </div>
  );
}
