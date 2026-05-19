"use client";

import { useState } from "react";

export type AffiliateCardProps = {
  partner: string;          // 'booking', 'getyourguide', etc.
  partnerName: string;
  partnerLogo?: string;     // optional
  url: string;              // pre-built affiliate URL
  contentType: string;
  contentId?: string;
  contentSlug: string;
  label: string;
  title: string;
  subtitle?: string;
  bgImage?: string;
  ctaText?: string;
  description?: string;
};

export function AffiliateCard({ partner, partnerName, url, contentType, contentId, contentSlug, label, title, subtitle, bgImage, ctaText = "Find stays", description }: AffiliateCardProps) {
  const [clicked, setClicked] = useState(false);

  async function trackAndGo(e: React.MouseEvent<HTMLAnchorElement>) {
    if (clicked) return;
    setClicked(true);
    // Fire-and-forget tracking — don't delay the click
    fetch("/api/affiliates/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partner, contentType, contentId, contentSlug, label }),
      keepalive: true,
    }).catch(() => {});
    // Continue with link naturally — no preventDefault
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-base-900 group">
      {/* Background image with gradient overlay */}
      {bgImage && (
        <>
          <img src={bgImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-50 transition-opacity" />
          <div className="absolute inset-0 bg-gradient-to-br from-base-950/95 via-base-950/60 to-base-950/95" />
        </>
      )}

      <div className="relative p-6 md:p-8">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-brand-400 text-[10px] font-mono tracking-[0.3em] uppercase">Sponsored</span>
          <div className="h-px w-8 bg-brand-500/40" />
          <span className="text-white/40 text-xs">via {partnerName}</span>
        </div>

        <h3 className="text-white font-display text-2xl md:text-3xl mb-2 leading-tight">{title}</h3>
        {subtitle && <p className="text-white/65 text-sm mb-4">{subtitle}</p>}
        {description && <p className="text-white/55 text-sm mb-5 leading-relaxed">{description}</p>}

        
        <a
          href={url}
          target="_blank"
          rel="sponsored noopener"
          onClick={trackAndGo}
          className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white px-5 py-3 rounded-lg font-medium text-sm transition-all"
        >
          {ctaText}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17L17 7M17 7H7M17 7v10" /></svg>
        </a>

        <p className="text-white/30 text-[10px] mt-4">
          We may earn a small commission if you book through this link, at no extra cost to you.
        </p>
      </div>
    </div>
  );
}
