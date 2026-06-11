"use client";

import { Home } from "lucide-react";

export type HotelsCardClientProps = {
  url: string;
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  title?: string;
  subtitle?: string;
};

export function HotelsCardClient({ url, contentType, contentId, contentSlug, contentName, title, subtitle }: HotelsCardClientProps) {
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
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-multiply"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 30%, rgba(120,90,40,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(120,90,40,0.1) 0%, transparent 50%)`,
          }}
          aria-hidden
        />
        <div
          className="absolute -top-2 left-1/2 -translate-x-1/2 w-32 h-7 bg-amber-700/15 border border-amber-900/10 rotate-[-1.5deg] pointer-events-none"
          aria-hidden
        />

        <div className="relative grid md:grid-cols-[auto_1fr_auto] gap-6 items-center px-6 md:px-8 py-7">
          <div className="shrink-0 w-14 h-14 bg-sky-100 border border-sky-300/60 rounded-xl flex items-center justify-center text-sky-800">
            <Home className="w-7 h-7" strokeWidth={2} />
          </div>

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

        <div className="absolute bottom-3 right-4 group/disc z-10">
          <button
            type="button"
            className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-600 hover:text-stone-800 transition-colors"
            aria-label="Affiliate disclosure"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
          <span className="invisible opacity-0 group-hover/disc:visible group-hover/disc:opacity-100 focus-within:visible focus-within:opacity-100 absolute bottom-full right-0 mb-2 w-64 p-2.5 bg-stone-900 text-stone-100 rounded-md text-[11px] leading-snug shadow-xl transition-opacity">
            When you book through this link, Hideout Nepal earns a small commission at no extra cost to you - it helps keep the site ad-free.
          </span>
        </div>
      </div>
    </section>
  );
}
