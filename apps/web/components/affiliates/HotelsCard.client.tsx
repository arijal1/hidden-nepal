"use client";

export type StayOption = { key: string; label: string; url: string };

export type HotelsCardClientProps = {
  url: string;
  options?: StayOption[];
  imageUrl?: string;
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  title?: string;
  subtitle?: string;
};

export function HotelsCardClient({ url, options = [], imageUrl, contentType, contentId, contentSlug, contentName, title, subtitle }: HotelsCardClientProps) {
  const label = `hideoutnepal-${contentType}-${contentSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const displayName = contentName.split(",")[0];

  function trackClick(variant: string) {
    fetch("/api/affiliates/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partner: "booking", contentType, contentId, contentSlug, label: `${label}-${variant}` }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <section className="my-10" aria-label="Where to stay">
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-base-900 shadow-2xl">
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-base-950 via-base-950/75 to-base-950/30" aria-hidden />

        <div className="relative px-6 py-8 md:px-10 md:py-10">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-400">Where to stay</p>
          <h3 className="mb-2 max-w-xl text-2xl font-bold leading-tight text-white md:text-3xl">
            {title ?? `Sleep well in ${displayName}`}
          </h3>
          <p className="mb-6 max-w-xl text-sm leading-relaxed text-white/70">
            {subtitle ?? "Pick the kind of stay you like. Prices, reviews and free cancellation on most rooms are shown live on Booking.com."}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={url}
              target="_blank"
              rel="sponsored noopener"
              onClick={() => trackClick("all")}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-400"
            >
              Find stays in {displayName}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 17L17 7M17 7H7M17 7v10" />
              </svg>
            </a>
            {options.map((o) => (
              <a
                key={o.key}
                href={o.url}
                target="_blank"
                rel="sponsored noopener"
                onClick={() => trackClick(o.key)}
                className="rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-sm text-white/85 backdrop-blur transition-colors hover:border-white/40 hover:bg-white/[0.12] hover:text-white"
              >
                {o.label}
              </a>
            ))}
          </div>

          <p className="mt-5 text-[11px] leading-snug text-white/40">
            Sponsored links. If you book, Hideout Nepal earns a small commission at no extra cost to you. It helps keep the site free.
          </p>
        </div>
      </div>
    </section>
  );
}
