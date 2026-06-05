import Link from "next/link";
import { getFestivalsThisWeek, getFestivalStatus } from "@/lib/supabase/queries/festivals";

export const revalidate = 1800; // 30 min

export async function FestivalsHappeningNow() {
  const festivals = await getFestivalsThisWeek(14);
  if (festivals.length === 0) return null;

  // Sort: live first, then starting_soon, then upcoming
  const sorted = [...festivals].sort((a, b) => {
    const sa = getFestivalStatus(a);
    const sb = getFestivalStatus(b);
    const rank = { live: 0, starting_soon: 1, upcoming: 2, ended_recently: 3, past: 4 };
    return rank[sa.state] - rank[sb.state];
  }).slice(0, 4);

  return (
    <section className="py-16 px-5 bg-gradient-to-b from-base-950 to-base-900">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-end justify-between flex-wrap gap-3">
          <div>
            <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              Happening in Nepal
            </p>
            <h2 className="font-display text-white text-3xl sm:text-4xl">Festivals this week</h2>
            <p className="text-white/45 text-sm mt-2 max-w-xl">Living traditions unfolding right now — the best time to experience Nepal beyond the postcard view.</p>
          </div>
          <Link href="/festivals" className="text-brand-400 hover:text-brand-300 text-sm font-mono">All festivals →</Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sorted.map((f) => {
            const status = getFestivalStatus(f);
            return (
              <Link
                key={f.id}
                href={`/festivals/${f.slug}`}
                className="group relative overflow-hidden rounded-xl border border-white/[0.08] hover:border-brand-500/40 transition-all bg-base-900"
              >
                {/* Cover image */}
                <div className="relative aspect-[4/5] overflow-hidden">
                  {f.coverImageUrl ? (
                    <img src={f.coverImageUrl} alt={f.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-brand-900/40 to-base-800" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-base-950 via-base-950/40 to-transparent" />

                  {/* Status badge */}
                  <div className="absolute top-3 left-3">
                    {status.state === "live" && (
                      <span className="bg-red-500/90 text-white text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded flex items-center gap-1.5">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                        </span>
                        Live Now
                      </span>
                    )}
                    {status.state === "starting_soon" && (
                      <span className="bg-amber-500/90 text-white text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded">
                        In {status.daysUntilStart === 1 ? "1 day" : `${status.daysUntilStart} days`}
                      </span>
                    )}
                    {status.state === "upcoming" && (
                      <span className="bg-white/15 text-white text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded">
                        In {status.daysUntilStart} days
                      </span>
                    )}
                  </div>
                </div>

                {/* Text */}
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h3 className="text-white font-display text-lg leading-tight">{f.name}</h3>
                  {f.nameNepali && <p className="text-white/55 text-sm mt-0.5">{f.nameNepali}</p>}
                  {f.tagline && <p className="text-white/50 text-xs mt-2 line-clamp-2">{f.tagline}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
