import type { Metadata } from "next";
import Link from "next/link";
import { getFestivalsThisWeek, getCurrentFestivals, getFestivalStatus, getUpcomingFestivals } from "@/lib/supabase/queries/festivals";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "What Festivals Are Happening in Nepal Right Now?",
  description: "Live calendar of festivals and jatras happening in Nepal this week and upcoming. Updated daily — never miss a celebration.",
  alternates: { canonical: "https://hideoutnepal.com/festivals/now" },
};

export default async function FestivalsNowPage() {
  const [current, upcoming30] = await Promise.all([
    getCurrentFestivals(),
    getUpcomingFestivals(20),
  ]);

  // Split upcoming into "this week" and "this month"
  const thisWeek = upcoming30.filter((f) => {
    const s = getFestivalStatus(f);
    return s.state === "starting_soon";
  });
  const thisMonth = upcoming30.filter((f) => {
    const s = getFestivalStatus(f);
    return s.state === "upcoming";
  });

  return (
    <main className="min-h-screen bg-base-950 px-5 py-20">
      <div className="max-w-6xl mx-auto">
        <header className="mb-16">
          <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-3 flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            Live calendar
          </p>
          <h1 className="font-display text-white text-4xl sm:text-5xl mb-3">Festivals happening in Nepal now</h1>
          <p className="text-white/55 max-w-2xl">A live, daily-updated calendar of every festival and jatra currently happening, starting soon, or upcoming this month. Plan around them — they're often the most extraordinary moments to be in Nepal.</p>
        </header>

        {/* CURRENTLY LIVE */}
        {current.length > 0 && (
          <section className="mb-16">
            <div className="mb-6 flex items-center gap-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              <h2 className="text-white font-display text-2xl">Live Right Now</h2>
              <span className="text-white/35 text-sm font-mono">({current.length})</span>
            </div>
            <FestivalGrid festivals={current} />
          </section>
        )}

        {/* STARTING THIS WEEK */}
        {thisWeek.length > 0 && (
          <section className="mb-16">
            <div className="mb-6 flex items-center gap-3">
              <h2 className="text-white font-display text-2xl">Starting this week</h2>
              <span className="text-white/35 text-sm font-mono">({thisWeek.length})</span>
            </div>
            <FestivalGrid festivals={thisWeek} />
          </section>
        )}

        {/* THIS MONTH */}
        {thisMonth.length > 0 && (
          <section className="mb-16">
            <div className="mb-6 flex items-center gap-3">
              <h2 className="text-white font-display text-2xl">Coming up this month</h2>
              <span className="text-white/35 text-sm font-mono">({thisMonth.length})</span>
            </div>
            <FestivalGrid festivals={thisMonth} />
          </section>
        )}

        {current.length === 0 && thisWeek.length === 0 && thisMonth.length === 0 && (
          <div className="text-center py-20">
            <p className="text-white/55 text-lg mb-4">No major festivals scheduled in the next 30 days.</p>
            <Link href="/festivals" className="text-brand-400 hover:text-brand-300">View all festivals →</Link>
          </div>
        )}

        <div className="mt-16 pt-8 border-t border-white/[0.06] text-center">
          <Link href="/festivals" className="text-brand-400 hover:text-brand-300 text-sm font-mono">Browse all Nepal festivals →</Link>
        </div>
      </div>
    </main>
  );
}

function FestivalGrid({ festivals }: { festivals: any[] }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {festivals.map((f) => {
        const status = getFestivalStatus(f);
        return (
          <Link key={f.id} href={`/festivals/${f.slug}`} className="group overflow-hidden rounded-xl border border-white/[0.08] hover:border-brand-500/40 transition-all bg-base-900">
            <div className="relative aspect-[16/10] overflow-hidden">
              {f.coverImageUrl ? (
                <img src={f.coverImageUrl} alt={f.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-brand-900/30 to-base-800" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-base-950 via-transparent to-transparent" />
              <div className="absolute top-3 left-3">
                {status.state === "live" && (
                  <span className="bg-red-500/90 text-white text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                    Live Now
                  </span>
                )}
                {status.state === "starting_soon" && (
                  <span className="bg-amber-500/90 text-white text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded">
                    In {status.daysUntilStart} {status.daysUntilStart === 1 ? "day" : "days"}
                  </span>
                )}
                {status.state === "upcoming" && (
                  <span className="bg-white/15 text-white text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded">
                    In {status.daysUntilStart} days
                  </span>
                )}
              </div>
            </div>
            <div className="p-4">
              <h3 className="text-white font-display text-lg leading-tight">{f.name}</h3>
              {f.nameNepali && <p className="text-white/55 text-sm mt-0.5">{f.nameNepali}</p>}
              {f.tagline && <p className="text-white/50 text-xs mt-2 line-clamp-2">{f.tagline}</p>}
              {f.startDate && (
                <p className="text-white/35 text-[11px] font-mono mt-3">
                  {new Date(f.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  {f.endDate && f.endDate !== f.startDate && ` — ${new Date(f.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
