import Link from "next/link";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import type { Festival } from "@/lib/supabase/queries/festivals";

export const SEASON_INFO: Record<string, { label: string; months: string; tagline: string; description: string }> = {
  spring: {
    label: "Spring",
    months: "March – May",
    tagline: "Color, chariots, and new beginnings",
    description: "Spring is when Nepal exhales after winter. Holi paints every street, Bhaktapur's Bisket Jatra hauls chariots through narrow lanes, and Buddha Jayanti draws pilgrims to Lumbini. The mountains are clearer than any other season.",
  },
  monsoon: {
    label: "Monsoon",
    months: "June – August",
    tagline: "Rain blessings and month-long chariot pulls",
    description: "Monsoon is alive with motion. Patan's Rato Machhindranath chariot crawls through the city for weeks, Gai Jatra fills Bhaktapur with satire and grief, and Janai Purnima sends thousands to Gosaikunda Lake.",
  },
  autumn: {
    label: "Autumn",
    months: "September – November",
    tagline: "Dashain, Tihar, and Kathmandu's greatest festival",
    description: "Autumn is the festival season — when most travelers visit. Indra Jatra fills Kathmandu Durbar Square with masked gods, Dashain empties the cities into the villages, and Tihar lights every doorway.",
  },
  winter: {
    label: "Winter",
    months: "December – February",
    tagline: "Lhosars, sesame sweets, and Shivaratri",
    description: "Winter brings the Tibetan-influenced Lhosars — three separate new years for the Tamang, Gurung, and Sherpa communities. Maha Shivaratri pulls thousands of sadhus to Pashupatinath under one full moon.",
  },
};

export function SeasonView({ season, festivals }: { season: string; festivals: Festival[] }) {
  const info = SEASON_INFO[season];
  return (
    <div className="min-h-screen bg-base-950 pb-24">
      <section className="pt-12 pb-10 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[1000px] mx-auto">
          <AnimatedSection>
            <Link href="/festivals" className="text-white/75 hover:text-white text-xs font-semibold tracking-wider uppercase mb-5 inline-block">← All festivals</Link>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-400 text-xs font-semibold tracking-[0.2em] uppercase">{info.months}</span>
              <div className="h-px w-16 bg-brand-500/60" />
            </div>
            <h1 className="font-display font-bold text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2.5rem, 5vw, 4rem)" }}>
              {info.label} festivals<br /><span className="italic text-brand-400 font-normal">{info.tagline}</span>
            </h1>
            <p className="text-white/85 text-base font-light mt-6 leading-relaxed max-w-2xl">{info.description}</p>
          </AnimatedSection>
        </div>
      </section>

      <div className="container max-w-[1000px] mx-auto px-5 py-14">
        <AnimatedSection>
          <h2 className="text-white text-xs font-semibold uppercase tracking-[0.18em] mb-5 pb-3 border-b-2 border-brand-500"><span className="text-brand-400 mr-2">01 ·</span>
            {festivals.length} {festivals.length === 1 ? "festival" : "festivals"} this season
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {festivals.map((f) => (
              <Link key={f.id} href={`/festivals/${f.slug}`} className="block bg-base-900 border border-white/[0.08] hover:border-brand-500/40 rounded-sm p-5 transition-all group">
                <div className="flex items-start justify-between mb-3 gap-3">
                  <div>
                    <h3 className="text-white font-display text-2xl mb-1 group-hover:text-brand-400 transition-colors">{f.name}</h3>
                    {f.nameNepali && <p className="text-white/40 text-sm">{f.nameNepali}</p>}
                  </div>
                  {f.isJatra && <span className="text-[10px] text-amber-400 font-mono bg-amber-400/10 px-2 py-0.5 rounded shrink-0">JATRA</span>}
                </div>
                <p className="text-white/85 text-sm leading-relaxed mb-3">{f.tagline ?? f.description}</p>
                <div className="flex items-center gap-2 text-xs text-white/40 font-mono">
                  <span>{f.startDate && new Date(f.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                  <span>·</span>
                  <span>{f.primaryRegion}</span>
                </div>
              </Link>
            ))}
          </div>
        </AnimatedSection>
      </div>
    </div>
  );
}
