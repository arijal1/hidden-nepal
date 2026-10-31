"use client";

import { useState } from "react";

// Booking.com APAC banners served by Commission Junction (PID 101756342).
const PID = "101756342";
const CLICK_HOST = "https://www.jdoqocy.com";
const IMG_HOST = "https://www.jdoqocy.com";
// CJ link IDs: wide 729x97 (desktop), 320x100 (mobile)
const WIDE = "17370007";
const MOBILE = "17370001";

export function CjBanner({ contentType, contentSlug }: { contentType: string; contentSlug: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  const sid = `hideoutnepal-${contentType}-${contentSlug}-banner`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 100);
  const href = `${CLICK_HOST}/click-${PID}-${WIDE}?sid=${encodeURIComponent(sid)}`;

  function track() {
    fetch("/api/affiliates/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partner: "booking", contentType, contentSlug, label: sid }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <div className="my-6 flex flex-col items-center gap-1.5">
      <a href={href} target="_blank" rel="sponsored noopener" onClick={track} className="block max-w-full">
        <picture>
          <source media="(min-width: 768px)" srcSet={`${IMG_HOST}/image-${PID}-${WIDE}`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${IMG_HOST}/image-${PID}-${MOBILE}`}
            alt="Find your place to stay on Booking.com"
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-auto max-w-full rounded-lg border border-white/10"
          />
        </picture>
      </a>
      <span className="text-[10px] uppercase tracking-widest text-white/30">Sponsored</span>
    </div>
  );
}
