import type { Metadata } from "next";
import { getRelatedFestivals } from "@/lib/related/find-related";
import { RelatedContent } from "@/components/shared/RelatedContent";
import { notFound } from "next/navigation";
import { getFestivalBySlug, getFestivalSlugs, getFestivalsBySeason, getKathmanduValleyFestivals } from "@/lib/supabase/queries/festivals";
import { SeasonView, SEASON_INFO } from "@/components/festivals/SeasonView";
import { FestivalDetail } from "@/components/festivals/FestivalDetail";
import { KVJatraView } from "@/components/festivals/KVJatraView";
import { getFestivalPlaces, toFestivalMapPoints } from "@/lib/map/festival-places";

export const revalidate = 3600;

const SEASON_SLUGS = ["spring", "monsoon", "autumn", "winter"];

export async function generateStaticParams() {
  const festivalSlugs = await getFestivalSlugs();
  return [
    ...SEASON_SLUGS.map((s) => ({ slug: s })),
    { slug: "kathmandu-valley-jatra" },
    ...festivalSlugs.map((s) => ({ slug: s })),
  ];
}

import { buildCoverOgUrl } from "@/lib/seo/og-image";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  // Season meta
  if (SEASON_SLUGS.includes(slug)) {
    const info = SEASON_INFO[slug];
    const title = `${info.label} Festivals in Nepal — ${info.months}`;
    const description = info.description.slice(0, 155);
    const ogImage = buildCoverOgUrl({ kicker: "Festival Calendar", title, meta: info.months });
    return {
      title,
      description,
      openGraph: { title, description, images: [{ url: ogImage, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title, description, images: [ogImage] },
      alternates: { canonical: `https://hideoutnepal.com/festivals/${slug}` },
    };
  }

  // KV Jatra meta
  if (slug === "kathmandu-valley-jatra") {
    const title = "Kathmandu Valley Jatras & Festivals — Complete Guide";
    const description = "Every major jatra and festival in Kathmandu, Patan, Bhaktapur, and Kirtipur. Living Goddess processions, chariot festivals, masked dances, and Newar traditions.";
    const ogImage = buildCoverOgUrl({ kicker: "Festival Guide", title: "Kathmandu Valley Jatras", meta: "Kathmandu, Patan, Bhaktapur & Kirtipur" });
    return {
      title,
      description,
      openGraph: { title, description, images: [{ url: ogImage, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title, description, images: [ogImage] },
      alternates: { canonical: "https://hideoutnepal.com/festivals/kathmandu-valley-jatra" },
    };
  }

  // Individual festival meta
  const festival = await getFestivalBySlug(slug);
  if (!festival) return { title: "Festival not found", robots: { index: false, follow: false } };
  const title = festival.seoTitle ?? `${festival.name} — ${festival.primaryRegion ?? "Nepal"} Festival Guide`;
  const description = festival.seoDescription ?? festival.description ?? festival.tagline ?? `${festival.name} festival guide`;
  const ogImage = buildCoverOgUrl({
    kicker: "Festival",
    title: festival.name,
    meta: festival.primaryRegion ? `${festival.primaryRegion}, Nepal` : "Nepal",
    subtitle: festival.tagline ?? undefined,
    imageUrl: (festival as any).coverImageUrl,
  });

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    alternates: { canonical: `https://hideoutnepal.com/festivals/${slug}` },
  };
}

export default async function FestivalSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // Season landing
  if (SEASON_SLUGS.includes(slug)) {
    const festivals = await getFestivalsBySeason(slug);
    return <SeasonView season={slug} festivals={festivals} />;
  }

  // KV Jatra special page
  if (slug === "kathmandu-valley-jatra") {
    const [festivals, places] = await Promise.all([
      getKathmanduValleyFestivals(),
      getFestivalPlaces(),
    ]);
    return <KVJatraView festivals={festivals} mapPoints={toFestivalMapPoints(places.out)} />;
  }

  // Individual festival
  const festival = await getFestivalBySlug(slug);
  if (!festival) notFound();
  const related = await getRelatedFestivals(festival.id, { season: festival.season, festivalType: festival.festivalType, limit: 4 });
  return (
    <>
      <FestivalDetail festival={festival} />
      <div className="px-5 pb-16 max-w-5xl mx-auto">
        <RelatedContent items={related} title="Festivals you might also explore" />
      </div>
    </>
  );
}
