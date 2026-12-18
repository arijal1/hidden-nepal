import { Suspense } from "react";
import type { Metadata } from "next";
import { websiteSchema } from "@/lib/seo/schema";
import { getDestinations, getHiddenGems } from "@/lib/supabase/queries/destinations";
import { getTreks, getTrekCount } from "@/lib/supabase/queries/treks";
import { HeroSection } from "@/components/home/HeroSection";
import { NepaliDivider } from "@/components/shared/NepaliDivider";
import { AltitudeScale } from "@/components/home/AltitudeScale";
import { StatsBanner } from "@/components/home/StatsBanner";
import { FestivalsHappeningNow } from "@/components/home/FestivalsHappeningNow";
import { DestinationsGrid } from "@/components/home/DestinationsGrid";
import { GemsSection } from "@/components/home/GemsSection";
import { TrekkingSection } from "@/components/home/TrekkingSection";
import { LivingCulture } from "@/components/home/LivingCulture";
import { AdventuresSection } from "@/components/home/AdventuresSection";
import { VisualJourney } from "@/components/home/VisualJourney";
import { getSignatureAdventures } from "@/lib/supabase/queries/adventures";
import {
  PlannerTeaser,
  SafetyBanner,
  HomeCTA,
} from "@/components/home/PlannerTeaser";
import { safeJsonLd } from "@/lib/security/json-ld";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: "Hideout Nepal — Discover Nepal's Best-Kept Secrets" },
  alternates: { canonical: "/" },
  description: "Your trusted travel partner for exploring Nepal. Hidden gems, treks, festivals, and curated itineraries from people who know the country.",
};

export default async function HomePage() {
  // Fetch real data in parallel
  // Fetch everything in parallel — one round-trip instead of two
  const [destResp, gems, treks, totalTreksResp, adventures, visualFramesResp, altitudeResp] = await Promise.all([
    getDestinations({}, 1, 6),
    getHiddenGems(6),
    getTreks(undefined, 6),
    getTrekCount(),
    getSignatureAdventures(),
    getDestinations({}, 1, 24),
    getDestinations({ sortBy: "elevation" } as any, 1, 6),
  ]);
  const altitudeItems = altitudeResp.data
    .filter((d: any) => typeof d.elevationM === "number" && d.elevationM > 0)
    .map((d: any) => ({ slug: d.slug, name: d.name, elevationM: Math.round(d.elevationM) }));
  const destinations = destResp.data;
  const destinationCount = destResp.total ?? destResp.data.length;
  const visualFrames = visualFramesResp.data.filter((d: any) => d.coverImageUrl).slice(0, 8);
  const trekCount = totalTreksResp;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteSchema()) }}
      />
      <main className="bg-base-950">
        <HeroSection destinationCount={destinationCount} trekCount={trekCount} />
        <StatsBanner destinationCount={destinationCount} trekCount={trekCount} />
        <AltitudeScale items={altitudeItems} />
        <Suspense fallback={null}><FestivalsHappeningNow /></Suspense>
        <NepaliDivider variant="flags" />
        <VisualJourney frames={visualFrames} />
        <DestinationsGrid destinations={destinations} totalCount={destinationCount} />
        <NepaliDivider variant="flags" />
        <GemsSection gems={gems} />
        <TrekkingSection treks={treks} />
        <NepaliDivider variant="flags" />
        <AdventuresSection adventures={adventures} />
        <PlannerTeaser />
        <NepaliDivider variant="flags" />
        <LivingCulture />
        <Suspense fallback={null}>
          <SafetyBanner />
        </Suspense>
        <NepaliDivider variant="dhaka-lg" />
        <HomeCTA />
      </main>
    </>
  );
}
