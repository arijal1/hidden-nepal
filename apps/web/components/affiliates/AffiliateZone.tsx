// components/affiliates/AffiliateZone.tsx
// Editorial "Traveler's Notebook" section that hosts affiliate offers
// Distinctive cream palette + Bricolage Grotesque font to stand out from the dark site

import { ReactNode } from "react";

export type AffiliateZoneProps = {
  /** Override default header text */
  title?: string;
  /** Smaller subtitle */
  subtitle?: string;
  /** Children: affiliate cards (use NotebookEntry below for consistency) */
  children: ReactNode;
  /** Compact mode — narrower, fits sidebars */
  compact?: boolean;
};

export function AffiliateZone({
  title = "The Traveler's Notebook",
  subtitle = "Hand-picked tools we genuinely use & recommend",
  children,
  compact = false,
}: AffiliateZoneProps) {
  return (
    <section
      className={`relative my-12 font-bricolage ${compact ? "max-w-md" : ""}`}
      aria-label="Affiliate recommendations"
    >
      {/* Cream paper-like container */}
      <div className="relative bg-[#FAF6EE] rounded-2xl overflow-hidden shadow-2xl border border-amber-900/10">
        {/* Subtle paper texture via gradient overlay */}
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

        {/* Header */}
        <header className="relative px-6 md:px-8 pt-9 pb-5 border-b border-amber-900/10">
          <div className="flex items-baseline justify-between gap-4 mb-2">
            <p className="text-amber-800/80 text-[10px] font-bold tracking-[0.35em] uppercase font-bricolage">
              No. 01 — Essentials
            </p>
            <p className="text-amber-900/40 text-[10px] font-mono tracking-wider">
              Affiliate-supported
            </p>
          </div>
          <h2 className="text-stone-900 text-3xl md:text-4xl font-bricolage font-bold leading-[1.05] tracking-tight mb-2">
            {title}
          </h2>
          <p className="text-stone-700/80 text-sm leading-relaxed">{subtitle}</p>
        </header>

        {/* Body — affiliate cards stack */}
        <div className="relative px-6 md:px-8 py-6 space-y-4">{children}</div>

        {/* Disclosure tooltip in corner */}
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
          <span className="invisible opacity-0 group-hover/disc:visible group-hover/disc:opacity-100 focus-within:visible focus-within:opacity-100 absolute bottom-full right-0 mb-2 w-72 p-2.5 bg-stone-900 text-stone-100 rounded-md text-[11px] leading-snug shadow-xl transition-opacity">
            When you book through these links, Hideout Nepal earns a small commission at no extra cost to you. It helps keep the site free of intrusive ads and funds the curated content you read here.
          </span>
        </div>
      </div>
    </section>
  );
}

/**
 * NotebookEntry — individual offer card styled to fit inside AffiliateZone's cream palette.
 * Renders a left-side icon/badge + content + CTA in a single tappable row.
 */
export type NotebookEntryProps = {
  /** Short tag like "STAY", "INSURANCE", "ACTIVITIES" */
  kicker: string;
  title: string;
  description: string;
  ctaText: string;
  ctaUrl: string;
  /** Optional small partner name shown after kicker */
  partner?: string;
  /** Lucide icon component */
  icon?: ReactNode;
  /** Accent color for the icon background (tailwind class fragment) */
  accent?: "amber" | "emerald" | "rose" | "sky";
  /** Click tracking callback (fire-and-forget) */
  onTrack?: () => void;
};

const ACCENT_MAP = {
  amber: { bg: "bg-amber-100", border: "border-amber-300/60", text: "text-amber-800", btnBg: "bg-stone-900 hover:bg-stone-800", btnText: "text-amber-50" },
  emerald: { bg: "bg-emerald-50", border: "border-emerald-300/60", text: "text-emerald-800", btnBg: "bg-emerald-700 hover:bg-emerald-800", btnText: "text-white" },
  rose: { bg: "bg-rose-50", border: "border-rose-300/60", text: "text-rose-800", btnBg: "bg-rose-700 hover:bg-rose-800", btnText: "text-white" },
  sky: { bg: "bg-sky-50", border: "border-sky-300/60", text: "text-sky-800", btnBg: "bg-sky-700 hover:bg-sky-800", btnText: "text-white" },
};

export function NotebookEntry({ kicker, title, description, ctaText, ctaUrl, partner, icon, accent = "amber", onTrack }: NotebookEntryProps) {
  const c = ACCENT_MAP[accent];
  return (
    <article className={`relative bg-white/70 border ${c.border} rounded-xl p-4 md:p-5 hover:bg-white transition-colors group`}>
      <div className="flex items-start gap-4">
        {/* Icon badge */}
        {icon && (
          <div className={`shrink-0 w-11 h-11 ${c.bg} ${c.border} border rounded-lg flex items-center justify-center ${c.text}`}>
            {icon}
          </div>
        )}

        <div className="flex-1 min-w-0">
          {/* Kicker tag */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`text-[10px] font-bold tracking-[0.25em] uppercase ${c.text}`}>{kicker}</span>
            {partner && (
              <>
                <span className="text-stone-400">·</span>
                <span className="text-stone-500 text-[11px]">{partner}</span>
              </>
            )}
          </div>

          {/* Title */}
          <h3 className="text-stone-900 font-bricolage font-bold text-lg leading-tight mb-1.5">{title}</h3>

          {/* Description */}
          <p className="text-stone-600 text-sm leading-relaxed mb-3">{description}</p>

          {/* CTA */}
          <a
          
            href={ctaUrl}
            target="_blank"
            rel="sponsored noopener"
            onClick={onTrack}
            className={`inline-flex items-center gap-1.5 ${c.btnBg} ${c.btnText} px-3.5 py-2 rounded-md text-xs font-semibold transition-colors`}
          >
            {ctaText}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7M17 7H7M17 7v10" />
            </svg>
          </a>
        </div>
      </div>
    </article>
  );
}
