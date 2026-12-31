import Link from "next/link";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { HotelsCard } from "@/components/affiliates/HotelsCard";
import { ThemedMap, type ThemedPoint } from "@/components/map/ThemedMap";
import { FESTIVAL_GROUPS } from "@/lib/map/themes";
import { FESTIVAL_MAP_VIEWS } from "@/lib/map/festival-places";
import type { Festival } from "@/lib/supabase/queries/festivals";

const CITIES = [
  { id: "Kathmandu", label: "Kathmandu", note: "Indra Jatra, Seto Machhindranath, Ghode Jatra" },
  { id: "Patan", label: "Patan (Lalitpur)", note: "Rato Machhindranath, Krishna Janmashtami" },
  { id: "Bhaktapur", label: "Bhaktapur", note: "Bisket Jatra, Gai Jatra, Navadurga dances" },
  { id: "Kirtipur", label: "Kirtipur", note: "Bagh Bhairab Jatra — off the tourist trail" },
];

export function KVJatraView({ festivals, mapPoints = [] }: { festivals: Festival[]; mapPoints?: ThemedPoint[] }) {
  // Group by city
  const byCity: Record<string, Festival[]> = {};
  CITIES.forEach((c) => byCity[c.id] = []);
  festivals.forEach((f) => {
    f.cities.forEach((c) => {
      if (byCity[c]) byCity[c].push(f);
    });
  });

  // Timeline order (by month)
  const timeline = [...festivals].sort((a, b) => {
    if (!a.startDate) return 1;
    if (!b.startDate) return -1;
    return new Date(a.startDate).getMonth() - new Date(b.startDate).getMonth();
  });

  return (
    <div className="min-h-screen bg-base-950 pb-24">
      {/* Hero */}
      <section className="pt-12 pb-12 px-5 border-b border-white/[0.06] relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-500/[0.08] via-transparent to-transparent pointer-events-none" />
        <div className="container max-w-[1100px] mx-auto relative">
          <AnimatedSection>
            <Link href="/festivals" className="text-white/75 hover:text-white text-xs font-semibold tracking-wider uppercase mb-5 inline-block">← All festivals</Link>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-400 text-xs font-semibold tracking-[0.2em] uppercase">Kathmandu Valley</span>
              <div className="h-px w-16 bg-brand-500/60" />
            </div>
            <h1 className="font-display font-bold text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2.5rem, 6.5vw, 5.5rem)" }}>
              The Valley<br /><span className="italic text-brand-400 font-normal">never stops celebrating.</span>
            </h1>
            <p className="text-white/85 text-base md:text-lg font-light mt-6 leading-relaxed max-w-3xl">
              In a square of land 30 km across — Kathmandu, Patan, Bhaktapur, Kirtipur — sit four ancient kingdoms with their own calendars, chariots, masked dances, and a Living Goddess. More festivals than most countries fit into a single year.
            </p>
          </AnimatedSection>
        </div>
      </section>

      {mapPoints.length > 0 && (
        <section className="container max-w-[1100px] mx-auto px-5 pt-10">
          <ThemedMap
            points={mapPoints}
            groups={FESTIVAL_GROUPS}
            noun="festival"
            views={FESTIVAL_MAP_VIEWS}
            initialView="valley"
          />
          <p className="mt-2 text-xs text-white/60">Kathmandu, Patan, Bhaktapur, and Kirtipur shrines and festival squares. Switch to All Nepal to see festivals beyond the Valley.</p>
        </section>
      )}

      <div className="container max-w-[1100px] mx-auto px-5 py-14 space-y-16">
        {/* Cultural overview */}
        <AnimatedSection>
          <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">01 ·</span>What you need to know</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Card title="Newar culture" body="The valley's indigenous Newar people built the festival calendar over centuries — Hindu and Buddhist traditions intertwined into something neither religion has elsewhere." />
            <Card title="The Living Goddess" body="The Kumari is a pre-pubescent girl selected as the living incarnation of the goddess Taleju. She appears publicly during Indra Jatra in a chariot procession." />
            <Card title="Chariot processions" body="Jatras involve massive wooden chariots — sometimes 60 feet tall — pulled by hand through narrow streets. The longest, Rato Machhindranath, lasts over a month." />
          </div>
        </AnimatedSection>

        {/* By city */}
        <AnimatedSection>
          <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">02 ·</span>By city</h2>
          <div className="space-y-6">
            {CITIES.map((city) => {
              const cityFestivals = byCity[city.id];
              if (cityFestivals.length === 0) return null;
              return (
                <div key={city.id} className="bg-base-900 border border-white/20 rounded-sm p-6 md:p-8">
                  <div className="flex items-baseline justify-between mb-4 flex-wrap gap-2">
                    <div>
                      <h3 className="text-white font-display text-3xl">{city.label}</h3>
                      <p className="text-white/75 text-xs mt-1">{city.note}</p>
                    </div>
                    <span className="text-brand-400 text-xs font-semibold">{cityFestivals.length} festivals</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {cityFestivals.map((f) => (
                      <Link key={f.id} href={`/festivals/${f.slug}`} className="flex items-start gap-3 p-3 rounded-sm hover:bg-white/[0.03] transition-all group">
                        <div className="text-brand-400 text-xs font-semibold mt-1 whitespace-nowrap">
                          {f.startDate && new Date(f.startDate).toLocaleDateString("en-US", { month: "short" })}
                        </div>
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium group-hover:text-brand-400 transition-colors">{f.name}</p>
                          <p className="text-white/85 text-xs leading-relaxed">{f.tagline ?? f.description}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </AnimatedSection>

        {/* Annual timeline */}
        <AnimatedSection>
          <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">03 ·</span>Annual timeline</h2>
          <div className="bg-base-900 border border-white/20 rounded-sm p-6">
            <div className="space-y-2">
              {timeline.map((f) => (
                <Link key={f.id} href={`/festivals/${f.slug}`} className="flex items-start gap-4 p-3 rounded-sm hover:bg-white/[0.03] border-b border-white/[0.03] last:border-0 transition-all group">
                  <div className="text-brand-400 text-xs font-semibold mt-1 w-20 whitespace-nowrap">
                    {f.startDate && new Date(f.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-white text-sm font-medium group-hover:text-brand-400 transition-colors">{f.name}</p>
                      {f.isJatra && <span className="text-[10px] text-gold-400 font-semibold">JATRA</span>}
                    </div>
                    <p className="text-white/85 text-xs">{f.cities.join(" · ")}</p>
                  </div>
                  <span className="text-white/85 text-xs">→</span>
                </Link>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* Affiliate: Hotels in the Valley */}
        <AnimatedSection>
          <HotelsCard
            contentType="destination"
            contentSlug="kathmandu-valley-jatra"
            contentName="Kathmandu Valley"
            latitude={27.7172}
            longitude={85.3240}
            title="Places to stay in Kathmandu Valley"
            subtitle="Hotels, guesthouses, and homestays for festival visitors"
          />
        </AnimatedSection>

        {/* Best viewing spots / tips */}
        <AnimatedSection>
          <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">04 ·</span>Tips for visitors</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Card title="When to come" body="Autumn (September–November) is peak festival season — Indra Jatra, Dashain, Tihar back to back. Spring (April) for Bisket Jatra and Seto Machhindranath." />
            <Card title="Where to stay" body="Stay in Patan or Bhaktapur, not just Thamel. You'll wake up to festival processions on your street rather than chasing them across town." />
            <Card title="Photography" body="Avoid flash during religious moments. Ask before photographing people in costume. The Kumari may never be photographed." />
            <Card title="Respectful attendance" body="Most festivals welcome respectful visitors. Some inner shrine rituals are restricted to Hindus or specific castes — observe from outside." />
          </div>
        </AnimatedSection>
      </div>
    </div>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="bg-base-900 border border-white/20 rounded-sm p-5">
      <p className="text-white font-medium mb-2">{title}</p>
      <p className="text-white/85 text-sm leading-relaxed">{body}</p>
    </div>
  );
}
