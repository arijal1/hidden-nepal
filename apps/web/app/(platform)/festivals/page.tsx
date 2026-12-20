import type { Metadata } from "next";
import Link from "next/link";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { getAllFestivals, getUpcomingFestivals } from "@/lib/supabase/queries/festivals";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { parseGeo } from "@/lib/map/coords";
import { ThemedMap, type ThemedPoint } from "@/components/map/ThemedMap";
import { FESTIVAL_GROUPS } from "@/lib/map/themes";

// Where each festival happens, taken from its first related destination.
const getFestivalPlaces = unstable_cache(
  async () => {
    const supabase = await createPublicClient();
    const { data: fests } = await supabase
      .from("festivals")
      .select("slug,name,primary_region,festival_type,season,related_destination_slugs")
      .eq("is_published", true);
    const slugs = Array.from(new Set((fests ?? []).map((f: any) => f.related_destination_slugs?.[0]).filter(Boolean)));
    const { data: dests } = slugs.length
      ? await supabase.from("destinations").select("slug,name,coordinates").in("slug", slugs)
      : { data: [] as any[] };
    const at = new Map((dests ?? []).map((d: any) => [d.slug, { name: d.name, c: parseGeo(d.coordinates) }]));
    const out: { slug: string; name: string; type: string; season: string; place: string; lng: number; lat: number }[] = [];
    let nationwide = 0;
    for (const f of (fests ?? []) as any[]) {
      if (/nationwide/i.test(f.primary_region ?? "")) { nationwide++; continue; }
      const hit = at.get(f.related_destination_slugs?.[0]);
      if (!hit?.c) continue;
      out.push({ slug: f.slug, name: f.name, type: f.festival_type, season: f.season, place: hit.name, lng: hit.c.lng, lat: hit.c.lat });
    }
    return { out, nationwide };
  },
  ["festival-places"],
  { revalidate: 3600, tags: ["festivals", "destinations"] }
);

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Nepal Festivals & Jatras — Year-Round Calendar",
  description: "Complete guide to Nepal's festivals and jatras — chariot processions, masked dances, sacred pilgrimages, and harvest celebrations from spring through winter.",
  alternates: { canonical: "https://hideoutnepal.com/festivals" },
};

const SEASONS = [
  { id: "spring", label: "Spring", months: "Mar – May", color: "from-emerald-500/20 to-amber-500/10" },
  { id: "monsoon", label: "Monsoon", months: "Jun – Aug", color: "from-blue-500/20 to-emerald-500/10" },
  { id: "autumn", label: "Autumn", months: "Sep – Nov", color: "from-amber-500/20 to-red-500/10" },
  { id: "winter", label: "Winter", months: "Dec – Feb", color: "from-slate-500/20 to-blue-500/10" },
];

export default async function FestivalsPage() {
  const [festivals, upcoming, places] = await Promise.all([
    getAllFestivals(),
    getUpcomingFestivals(3),
    getFestivalPlaces(),
  ]);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const mapPoints: ThemedPoint[] = places.out
    .filter((p) => FESTIVAL_GROUPS.some((g) => g.key === p.type))
    .map((p) => ({
      lng: p.lng,
      lat: p.lat,
      item: { id: p.slug, label: p.name, sub: `${p.place} · ${cap(p.season)}`, href: `/festivals/${p.slug}`, group: p.type, glyph: FESTIVAL_GROUPS.find((g) => g.key === p.type)!.glyph },
    }));

  const bySeason: Record<string, typeof festivals> = { spring: [], monsoon: [], autumn: [], winter: [] };
  festivals.forEach((f) => { if (bySeason[f.season]) bySeason[f.season].push(f); });

  return (
    <div className="min-h-screen bg-base-950 pb-24">
      {/* Hero */}
      <section className="pt-12 pb-12 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[1100px] mx-auto">
          <AnimatedSection>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-400 text-xs font-mono tracking-[0.3em] uppercase">Festivals & Jatras</span>
              <div className="h-px w-16 bg-brand-500/60" />
            </div>
            <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
              Nepal moves<br /><span className="italic text-brand-400 font-normal">to its festivals.</span>
            </h1>
            <p className="text-white/75 text-base md:text-lg font-light mt-6 leading-relaxed max-w-2xl">
              Hindu, Buddhist, Newari, Tamang, Sherpa, Tharu — every community brings its own calendar. The result is a year that almost never stops celebrating something. Here's the complete guide.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="container max-w-[1100px] mx-auto px-5 pt-10">
        <ThemedMap points={mapPoints} groups={FESTIVAL_GROUPS} noun="festival" />
        <p className="mt-2 text-xs text-white/60">Pinned at the main place each festival is celebrated. Nationwide festivals such as Dashain and Tihar are not pinned.</p>
      </section>

      <div className="container max-w-[1100px] mx-auto px-5 py-14 space-y-16">
        {/* Upcoming */}
        {upcoming.length > 0 && (
          <AnimatedSection>
            <div className="flex items-baseline justify-between mb-5">
              <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">Coming up next</h2>
              <Link href="/festivals/kathmandu-valley-jatra" className="text-white/70 hover:text-white text-xs">Kathmandu Valley Jatras →</Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {upcoming.map((f) => (
                <Link key={f.id} href={`/festivals/${f.slug}`} className="block bg-base-900 border border-white/[0.08] hover:border-brand-500/40 rounded-xl p-5 transition-all group">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-brand-400 text-[10px] font-mono uppercase tracking-widest">{f.season}</span>
                    {f.isJatra && <span className="text-[10px] text-amber-400 font-mono">JATRA</span>}
                  </div>
                  <h3 className="text-white font-display text-2xl mb-1 group-hover:text-brand-400 transition-colors">{f.name}</h3>
                  {f.nameNepali && <p className="text-white/70 text-sm mb-2">{f.nameNepali}</p>}
                  <p className="text-white/75 text-sm leading-relaxed mb-3">{f.tagline ?? f.description}</p>
                  <div className="flex items-center gap-2 text-xs text-white/70 font-mono">
                    <span>{f.startDate && new Date(f.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    <span>·</span>
                    <span>{f.primaryRegion}</span>
                  </div>
                </Link>
              ))}
            </div>
          </AnimatedSection>
        )}

        {/* Season tiles */}
        <AnimatedSection>
          <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-5">Browse by season</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {SEASONS.map((s) => (
              <Link key={s.id} href={`/festivals/${s.id}`} className={`block bg-gradient-to-br ${s.color} border border-white/[0.08] hover:border-brand-500/40 rounded-xl p-5 transition-all group`}>
                <p className="text-white font-display text-2xl mb-1 group-hover:text-brand-400 transition-colors">{s.label}</p>
                <p className="text-white/75 text-xs font-mono mb-3">{s.months}</p>
                <p className="text-white/70 text-xs">{bySeason[s.id]?.length ?? 0} festivals</p>
              </Link>
            ))}
          </div>
        </AnimatedSection>

        {/* Kathmandu Valley feature */}
        <AnimatedSection>
          <Link href="/festivals/kathmandu-valley-jatra" className="block relative overflow-hidden rounded-2xl border border-white/[0.08] hover:border-brand-500/40 group transition-all">
            <div className="bg-gradient-to-br from-brand-500/15 to-base-900 p-8 md:p-10">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-brand-400 text-[10px] font-mono tracking-[0.3em] uppercase">Featured</span>
                <div className="h-px w-12 bg-brand-500/60" />
              </div>
              <h2 className="font-display text-white text-3xl md:text-5xl mb-3 group-hover:text-brand-400 transition-colors">
                Kathmandu Valley Jatras
              </h2>
              <p className="text-white/65 text-base max-w-2xl leading-relaxed mb-5">
                The Valley alone has more festivals than most countries. From the month-long Rato Machhindranath to the masked Indra Jatra — a complete guide to chariot processions, Living Goddesses, and Newari traditions found nowhere else.
              </p>
              <span className="text-brand-400 text-sm font-mono">Explore the Valley calendar →</span>
            </div>
          </Link>
        </AnimatedSection>

        {/* Full A-Z list */}
        <AnimatedSection>
          <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-5">All festivals A–Z</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {[...festivals].sort((a, b) => a.name.localeCompare(b.name)).map((f) => (
              <Link key={f.id} href={`/festivals/${f.slug}`} className="flex items-center justify-between bg-base-900 hover:bg-base-800 border border-white/[0.04] rounded-lg px-4 py-3 transition-all">
                <div>
                  <p className="text-white text-sm font-medium">{f.name}</p>
                  <p className="text-white/70 text-[11px] font-mono">{f.primaryRegion}</p>
                </div>
                <span className="text-white/70 text-xs">→</span>
              </Link>
            ))}
          </div>
        </AnimatedSection>
      </div>
    </div>
  );
}
