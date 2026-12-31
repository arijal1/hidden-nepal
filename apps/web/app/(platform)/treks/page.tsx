import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { getTreks as getTreksRaw } from "@/lib/supabase/queries/treks";

const getTreks = unstable_cache(getTreksRaw, ["treks-list"], { revalidate: 3600, tags: ["treks"] });
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/shared/AnimatedSection";
import { TreksOverviewMap, type OverviewRoute } from "@/components/treks/TreksOverviewMap";
import { ShowOnMapButton } from "@/components/treks/ShowOnMapButton";
import { getTrekRoute } from "@/lib/content/trek-routes";
import { difficultyConfig } from "@/lib/utils/formatters";
import type { TrekDifficulty } from "@/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: TrekDifficulty }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  return {
    alternates: { canonical: "/treks" },
    title: "Trekking Routes in Nepal",
    description: "Complete guide to Nepal's best trekking routes. EBC, Annapurna Circuit, Manaslu, and dozens more. Permits, elevation profiles, difficulty ratings.",
    ...(sp.difficulty ? { robots: { index: false, follow: true } } : {}),
  };
}

export const revalidate = 86400;

const DIFFICULTIES: { value: TrekDifficulty | "all"; label: string }[] = [
  { value: "all", label: "All Levels" },
  { value: "easy", label: "Easy" },
  { value: "moderate", label: "Moderate" },
  { value: "strenuous", label: "Strenuous" },
  { value: "extreme", label: "Extreme" },
];

export default async function TreksPage({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: TrekDifficulty }>;
}) {
  const sp = await searchParams;
  const treks = await getTreks(sp.difficulty, 100);
  const active = sp.difficulty ?? "all";

  const routes: OverviewRoute[] = [];
  const unmapped: { slug: string; name: string }[] = [];
  for (const t of treks as any[]) {
    const dbWaypoints = Array.isArray(t.routeWaypoints)
      ? t.routeWaypoints.filter(
          (w: any) =>
            w &&
            typeof w.lng === "number" &&
            typeof w.lat === "number" &&
            Number.isFinite(w.lng) &&
            Number.isFinite(w.lat)
        )
      : [];
    const waypoints = dbWaypoints.length > 1 ? dbWaypoints : getTrekRoute(t.slug)?.waypoints ?? [];
    if (waypoints.length > 1) {
      routes.push({
        slug: t.slug,
        name: t.name,
        difficulty: t.difficulty,
        days: t.durationDays ?? null,
        maxElevationM: t.maxElevationM ?? null,
        coords: waypoints.map((w: { lng: number; lat: number }) => [w.lng, w.lat] as [number, number]),
      });
    } else {
      unmapped.push({ slug: t.slug, name: t.name });
    }
  }

  return (
    <div className="min-h-screen bg-base-950 pb-24">
      {/* Header */}
      <section className="border-b border-white/[0.06] pt-12 pb-10 px-5">
        <div className="container max-w-[1200px] mx-auto">
          <AnimatedSection>
            <p className="section-label mb-3">Trekking Routes</p>
            <h1 className="text-display-lg text-white mb-2">
              Nepal's trails<br />
              <em className="italic text-white/65">from valley floor to glacier</em>
            </h1>
            <p className="text-white/70 text-sm max-w-md mt-3">
              Every major route with elevation profiles, permit info, emergency contacts, and offline maps.
            </p>
          </AnimatedSection>

          <AnimatedSection delay={0.1} className="flex gap-2 flex-wrap mt-8">
            {DIFFICULTIES.map((d) => (
              <Link
                key={d.value}
                href={d.value === "all" ? "/treks" : `/treks?difficulty=${d.value}`}
                rel={d.value === "all" ? undefined : "nofollow"}
                className={`px-4 py-2 rounded-full border text-sm transition-all duration-200 ${
                  active === d.value
                    ? "border-brand-500/50 bg-brand-500/10 text-brand-400"
                    : "border-white/[0.08] bg-white/[0.03] text-white/75 hover:text-white/80"
                }`}
              >
                {d.label}
              </Link>
            ))}
          </AnimatedSection>
        </div>
      </section>

      {/* Route map */}
      {routes.length > 0 && (
        <section id="treks-map" className="px-5 pt-10 scroll-mt-24">
          <div className="container max-w-[1200px] mx-auto">
            <TreksOverviewMap routes={routes} unmapped={unmapped} />
          </div>
        </section>
      )}

      {/* Trek cards */}
      <section className="px-5 py-12">
        <div className="container max-w-[1200px] mx-auto">
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {treks.map((trek) => (
              <StaggerItem key={trek.id}>
                <TrekCard trek={trek} mapped={routes.some((r) => r.slug === trek.slug)} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Permit info strip */}
      <section id="permits" className="px-5 scroll-mt-24">
        <div className="container max-w-[1200px] mx-auto">
          <div className="p-8 rounded-2xl border border-white/[0.07] bg-white/[0.02]">
            <h3 className="text-white font-display text-xl mb-4">Trekking Permits in Nepal</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: "TIMS Card", cost: "$20 USD", desc: "Required for all trekking areas. Available in Kathmandu & Pokhara." },
                { name: "National Park Entry", cost: "$30–100 USD", desc: "Sagarmatha, Annapurna, Manaslu, Langtang, etc. Zone-dependent." },
                { name: "Restricted Area Permit", cost: "$100+/week", desc: "Required for Mustang, Manaslu, Dolpo. Must book through agent." },
              ].map((permit) => (
                <div key={permit.name} className="flex gap-3">
                  <span className="text-brand-400 text-lg mt-0.5 shrink-0">◈</span>
                  <div>
                    <p className="text-white/80 text-sm font-medium">{permit.name}</p>
                    <p className="text-brand-400 text-xs font-mono mt-0.5">{permit.cost}</p>
                    <p className="text-white/65 text-xs mt-1 leading-relaxed">{permit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function TrekCard({ trek, mapped }: { trek: any; mapped: boolean }) {
  const cfg = difficultyConfig[trek.difficulty as TrekDifficulty] ?? difficultyConfig.moderate;

  return (
    <div className="group rounded-2xl overflow-hidden border border-white/[0.07] hover:border-white/15 hover:-translate-y-1 transition-all duration-350 shadow-card">
      <Link href={`/treks/${trek.slug}`} className="block">
        <div className="relative h-48">
          <Image
            src={trek.coverImageUrl}
            alt={trek.name}
            fill
            sizes="(max-width:768px) 100vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-card-gradient" />
          <div
            className="absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full border"
            style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.border }}
          >
            {cfg.label}
          </div>
        </div>
        <div className="p-5 pb-3 bg-white/[0.02]">
          <h3 className="text-white font-display font-semibold text-lg mb-3">{trek.name}</h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Stat label="Days" value={trek.durationDays} />
            <Stat label="Max Elev" value={trek.maxElevationM ? `${trek.maxElevationM.toLocaleString("en-US")}m` : "n/a"} />
            <Stat label="Distance" value={trek.distanceKm ? `${trek.distanceKm}km` : "n/a"} />
          </div>
        </div>
      </Link>
      <div className="flex items-center justify-between px-5 pb-4 pt-3 bg-white/[0.02] border-t border-white/[0.06]">
        <span className="text-white/65 text-xs font-mono">
          {trek.permitRequired ? "🎫 Permit required" : "✓ No special permit"}
        </span>
        {mapped ? (
          <ShowOnMapButton slug={trek.slug} />
        ) : (
          <Link href={`/treks/${trek.slug}`} className="text-brand-400 text-sm">→</Link>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-white/65 text-[9px] font-mono uppercase tracking-wider">{label}</p>
      <p className="text-white/70 text-sm font-mono mt-0.5">{value}</p>
    </div>
  );
}
