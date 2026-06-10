// components/affiliates/HotelsCard.tsx
// Standalone Booking.com card with the editorial "Notebook" aesthetic.
// Use on destination / festival pages where only lodging is relevant.
"use client";

import { Home } from "lucide-react";
import { buildAffiliateUrl } from "@/lib/affiliates/buildUrl";

export type HotelsCardProps = {
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  latitude?: number | null;
  longitude?: number | null;
  searchQuery?: string;
  /** Override title (default: "Where to stay in {name}") */
  title?: string;
  /** Override subtitle */
  subtitle?: string;
};

export function HotelsCard({ contentType, contentId, contentSlug, contentName, latitude, longitude, searchQuery, title, subtitle }: HotelsCardProps) {
  const url = buildAffiliateUrl({
    partnerId: "booking",
    contentType,
    contentSlug,
    latitude: latitude ?? undefined,
    longitude: longitude ?? undefined,
    searchQuery: searchQuery ?? (latitude && longitude ? undefined : contentName),
  });

  if (!url) return null;

  const label = `hideoutnepal-${contentType}-${contentSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const displayName = contentName.split(",")[0];

  function trackClick() {
    fetch("/api/affiliates/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partner: "booking", contentType, contentId, contentSlug, label }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <section className="relative my-10 font-bricolage" aria-label="Lodging recommendation">
      <div className="relative bg-[#FAF6EE] rounded-2xl overflow-hidden shadow-2xl border border-amber-900/10">
        {/* Subtle paper texture */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-multiply"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 30%, rgba(120,90,40,0.15) 0%, transparent 50%),
                              radial-gradient(circle at 80% 70%, rgba(120,90,40,0.1) 0%, transparent 50%)`,
          }}
          aria-hidden
        />

        {/* Top tape decoration */}
        <div
          className="absolute -top-2 left-1/2 -translate-x-1/2 w-32 h-7 bg-amber-700/15 border border-amber-900/10 rotate-[-1.5deg] pointer-events-none"
          aria-hidden
        />

        <div className="relative grid md:grid-cols-[auto_1fr_auto] gap-6 items-center px-6 md:px-8 py-7">
          {/* Icon badge */}
          <div className="shrink-0 w-14 h-14 bg-sky-100 border border-sky-300/60 rounded-xl flex items-center justify-center text-sky-800">
            <Home className="w-7 h-7" strokeWidth={2} />
          </div>

          {/* Content */}
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-sky-800 text-[10px] font-bold tracking-[0.3em] uppercase">Stay</span>
              <span className="text-stone-400">·</span>
              <span className="text-stone-500 text-[11px]">Booking.com</span>
            </div>
            <h3 className="text-stone-900 font-bricolage font-bold text-xl md:text-2xl leading-tight mb-1.5">
              {title ?? `Where to stay in ${displayName}`}
            </h3>
            <p className="text-stone-600 text-sm leading-relaxed">
              {subtitle ?? "Compare guesthouses, hotels, and lodges with real-time prices, traveler reviews, and free cancellation on most stays."}
            </p>
          </div>

          {/* CTA */}
          <a
          
            href={url}
            target="_blank"
            rel="sponsored noopener"
            onClick={trackClick}
            className="shrink-0 inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-amber-50 px-5 py-3 rounded-lg font-semibold text-sm transition-colors whitespace-nowrap"
          >
            Find stays
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7M17 7H7M17 7v10" />
            </svg>
          </a>
        </div>

        {/* Footer disclosure */}
        <div className="relative px-6 md:px-8 py-3 border-t border-amber-900/10 bg-amber-900/[0.03]">
          <p className="text-stone-600 text-[11px] leading-snug">
            <span className="font-bold text-stone-700">Note:</span> When you book through this link, Hideout Nepal earns a small commission at no extra cost to you — it helps keep the site ad-free.
          </p>
        </div>
      </div>
    </section>
  );
}
