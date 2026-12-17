import Link from "next/link";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { HotelsCard } from "@/components/affiliates/HotelsCard";
import type { Festival } from "@/lib/supabase/queries/festivals";
import { festivalSchema, breadcrumbSchema, faqSchema } from "@/lib/seo/schema";
import { safeJsonLd } from "@/lib/security/json-ld";

// Resolve festival location to coords for Booking.com search
// Generic regions ("Nationwide") default to Kathmandu — primary travel hub
const CITY_COORDS: Record<string, { lat: number; lng: number; name: string }> = {
  Kathmandu: { lat: 27.7172, lng: 85.3240, name: "Kathmandu" },
  Patan: { lat: 27.6726, lng: 85.3239, name: "Patan" },
  Lalitpur: { lat: 27.6710, lng: 85.3250, name: "Lalitpur" },
  Bhaktapur: { lat: 27.6710, lng: 85.4298, name: "Bhaktapur" },
  Kirtipur: { lat: 27.6786, lng: 85.2773, name: "Kirtipur" },
  Pokhara: { lat: 28.2096, lng: 83.9856, name: "Pokhara" },
  Lumbini: { lat: 27.4833, lng: 83.2761, name: "Lumbini" },
  Boudhanath: { lat: 27.7215, lng: 85.3618, name: "Boudhanath" },
  Pashupatinath: { lat: 27.7106, lng: 85.3486, name: "Pashupatinath" },
  Janakpurdham: { lat: 26.7288, lng: 85.9266, name: "Janakpurdham" },
  Janakpur: { lat: 26.7288, lng: 85.9266, name: "Janakpur" },
  Gosaikunda: { lat: 28.0833, lng: 85.4167, name: "Gosaikunda" },
  Namche: { lat: 27.8047, lng: 86.7099, name: "Namche Bazaar" },
  Tengboche: { lat: 27.8367, lng: 86.7647, name: "Tengboche" },
  Devghat: { lat: 27.7000, lng: 84.4333, name: "Devghat" },
};

function resolveBookingLocation(festival: Festival): { lat: number; lng: number; name: string } {
  // 1. Try exact match on primary_region or first city
  for (const candidate of [festival.primaryRegion, ...festival.cities]) {
    if (!candidate) continue;
    // Try exact key match
    if (CITY_COORDS[candidate]) return CITY_COORDS[candidate];
    // Try partial — e.g. "Tundikhel, Kathmandu" → Kathmandu
    for (const cityKey of Object.keys(CITY_COORDS)) {
      if (candidate.includes(cityKey)) return CITY_COORDS[cityKey];
    }
  }
  // 2. Default to Kathmandu (primary travel hub for international visitors)
  return CITY_COORDS.Kathmandu;
}

export function FestivalDetail({ festival }: { festival: Festival }) {
  const dateRange = formatDateRange(festival.startDate, festival.endDate);

  return (
    <>
      {/* Schema.org JSON-LD: Festival + Breadcrumb + FAQ */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(festivalSchema(festival)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: safeJsonLd(breadcrumbSchema([
          { name: "Home", url: "https://hideoutnepal.com" },
          { name: "Festivals", url: "https://hideoutnepal.com/festivals" },
          { name: festival.name, url: `https://hideoutnepal.com/festivals/${festival.slug}` },
        ]))
      }} />
      {festival.faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: safeJsonLd(faqSchema(festival.faqs.map((f: any) => ({ question: f.q, answer: f.a }))))
        }} />
      )}

      <div className="min-h-screen bg-base-950 pb-24">
        {/* Hero */}
        <section className="pt-12 pb-10 px-5 border-b-[3px] border-white/80">
          <div className="container max-w-[1000px] mx-auto">
            <AnimatedSection>
              <Link href="/festivals" className="text-white/75 hover:text-white text-xs font-semibold tracking-wider uppercase mb-5 inline-block">← All festivals</Link>
              <div className="flex items-center gap-3 mb-4 flex-wrap">
                <span className="text-brand-400 text-xs font-semibold tracking-[0.2em] uppercase">{festival.season} · {festival.festivalType}</span>
                {festival.isJatra && <span className="text-[11px] text-gold-400 font-semibold tracking-wider border border-gold-400/60 px-2 py-1 rounded-sm">JATRA</span>}
                {festival.isKathmanduValley && <Link href="/festivals/kathmandu-valley-jatra" className="text-[11px] text-brand-400 font-semibold tracking-wider border border-brand-400/60 px-2 py-1 rounded-sm hover:bg-brand-400/15">VALLEY</Link>}
              </div>
              <h1 className="font-display font-bold text-white leading-[1.05] tracking-[-0.015em] mb-2" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
                {festival.name}
              </h1>
              {festival.nameNepali && <p className="text-white/80 text-xl mb-5">{festival.nameNepali}</p>}
              {festival.tagline && <p className="text-brand-400 text-lg italic leading-relaxed max-w-2xl">{festival.tagline}</p>}
            </AnimatedSection>
          </div>
        </section>

        <div className="container max-w-[1000px] mx-auto px-5 py-14 space-y-12">
          {/* Quick facts */}
          <AnimatedSection>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Fact label="When" value={dateRange} />
              <Fact label="Region" value={festival.primaryRegion ?? "—"} />
              <Fact label="Calendar" value={festival.lunarCalendar ?? "—"} />
              <Fact label="Type" value={festival.festivalType} />
            </div>
          </AnimatedSection>

          {/* Description */}
          {festival.description && (
            <AnimatedSection>
              <p className="text-white/90 text-lg leading-relaxed max-w-3xl">{festival.description}</p>
            </AnimatedSection>
          )}

          {/* Full story */}
          {festival.fullStory && (
            <AnimatedSection>
              <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">01 ·</span>The story</h2>
              <div className="prose prose-invert prose-lg max-w-3xl">
                <p className="text-white/85 leading-relaxed">{festival.fullStory}</p>
              </div>
            </AnimatedSection>
          )}

          {/* Cultural notes */}
          {festival.culturalNotes && (
            <AnimatedSection>
              <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">02 ·</span>Cultural context</h2>
              <p className="text-white/85 leading-relaxed max-w-3xl">{festival.culturalNotes}</p>
            </AnimatedSection>
          )}

          {/* Etiquette */}
          {(festival.etiquetteDos.length > 0 || festival.etiquetteDonts.length > 0) && (
            <AnimatedSection>
              <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">03 ·</span>Visitor etiquette</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {festival.etiquetteDos.length > 0 && (
                  <div className="bg-emerald-500/[0.06] border-t-[3px] border-emerald-400 rounded-sm p-5">
                    <p className="text-emerald-300 text-xs font-semibold uppercase tracking-[0.18em] mb-3">Do</p>
                    <ul className="space-y-2">{festival.etiquetteDos.map((e, i) => <li key={i} className="text-white/90 text-sm">✓ {e}</li>)}</ul>
                  </div>
                )}
                {festival.etiquetteDonts.length > 0 && (
                  <div className="bg-red-500/[0.06] border-t-[3px] border-red-400 rounded-sm p-5">
                    <p className="text-red-300 text-xs font-semibold uppercase tracking-[0.18em] mb-3">Don't</p>
                    <ul className="space-y-2">{festival.etiquetteDonts.map((e, i) => <li key={i} className="text-white/90 text-sm">✗ {e}</li>)}</ul>
                  </div>
                )}
              </div>
            </AnimatedSection>
          )}

          {/* Best for */}
          {festival.bestFor.length > 0 && (
            <AnimatedSection>
              <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">04 ·</span>Best for</h2>
              <div className="flex flex-wrap gap-2">
                {festival.bestFor.map((b) => <span key={b} className="text-white/90 text-sm border border-white/30 rounded-sm px-3 py-1.5 capitalize">{b.replace(/-/g, " ")}</span>)}
              </div>
            </AnimatedSection>
          )}

          {/* FAQs */}
          {festival.faqs.length > 0 && (
            <AnimatedSection>
              <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">05 ·</span>Frequently asked</h2>
              <div className="space-y-2">
                {festival.faqs.map((faq: any, i: number) => (
                  <details key={i} className="bg-base-900 border border-white/20 rounded-sm p-5">
                    <summary className="text-white font-medium cursor-pointer">{faq.q}</summary>
                    <p className="text-white/85 mt-3 leading-relaxed">{faq.a}</p>
                  </details>
                ))}
              </div>
            </AnimatedSection>
          )}

          {/* Affiliate */}
          {(() => {
            const loc = resolveBookingLocation(festival);
            return (
              <AnimatedSection>
                <HotelsCard
                  contentType="destination"
                  contentSlug={festival.slug}
                  contentName={loc.name}
                  latitude={loc.lat}
                  longitude={loc.lng}
                  title={`Places to stay in ${loc.name}`}
                  subtitle="Hotels, guesthouses, and homestays for festival visitors"
                />
              </AnimatedSection>
            );
          })()}

          {/* Related */}
          {festival.relatedDestinationSlugs.length > 0 && (
            <AnimatedSection>
              <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">06 ·</span>Related destinations</h2>
              <div className="flex flex-wrap gap-2">
                {festival.relatedDestinationSlugs.map((s) => (
                  <Link key={s} href={`/destinations/${s}`} className="text-white hover:text-white text-sm font-medium border border-white/35 hover:border-brand-400 hover:bg-brand-500/15 rounded-sm px-4 py-2 capitalize">
                    {s.replace(/-/g, " ")} →
                  </Link>
                ))}
              </div>
            </AnimatedSection>
          )}
        </div>
      </div>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-base-900 border border-white/20 border-t-[3px] border-t-brand-500 rounded-sm p-4">
      <p className="text-white/70 text-[11px] font-semibold uppercase tracking-[0.14em] mb-1">{label}</p>
      <p className="text-white text-sm capitalize">{value}</p>
    </div>
  );
}

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return "Date varies";
  const s = new Date(start);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };
  if (!end) return s.toLocaleDateString("en-US", opts);
  const e = new Date(end);
  return `${s.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${e.toLocaleDateString("en-US", opts)}`;
}
