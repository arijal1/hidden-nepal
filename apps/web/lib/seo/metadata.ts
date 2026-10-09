// lib/seo/metadata.ts

import type { Metadata } from "next";
import type { Destination, Trek } from "@/types";
import { buildCoverOgUrl } from "@/lib/seo/og-image";
import { stripBrand } from "@/lib/seo/title";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";
const SITE_NAME = "Hideout Nepal";

// ─── Destination Page Metadata ────────────────────────

export function getDestinationMetadata(destination: Destination): Metadata {
  const title = stripBrand(destination.seoTitle ?? `${destination.name} Travel Guide`);
  const description =
    destination.seoDescription ??
    `Discover ${destination.name} in ${destination.province}, Nepal. ${destination.tagline}. Travel tips, how to reach, best time to visit, and hidden gems.`;

  const ogImage = buildCoverOgUrl({
    kicker: "Destination",
    title: destination.name,
    meta: destination.province ? `${destination.province}, Nepal` : "Nepal",
    subtitle: destination.tagline,
    imageUrl: destination.coverImageUrl,
  });

  return {
    title,
    description,
    keywords: [
      destination.name,
      `${destination.name} Nepal`,
      `how to reach ${destination.name}`,
      `${destination.name} travel guide`,
      `${destination.province} Nepal`,
      ...(destination.tags ?? []),
    ],
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/destinations/${destination.slug}`,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: `${SITE_URL}/destinations/${destination.slug}`,
    },
  };
}

// ─── Trek Page Metadata ───────────────────────────────

export function getTrekMetadata(trek: Trek): Metadata {
  const title = `${trek.name} Trek Guide — Nepal`;
  const description = `Complete guide to the ${trek.name} trek in Nepal. ${trek.durationDays}-day ${trek.difficulty} trek reaching ${trek.maxElevationM}m. Permits, itinerary, tips, and more.`;

  const ogImage = buildCoverOgUrl({
    kicker: "Trek Guide",
    title: trek.name,
    meta: `${trek.durationDays} Days · ${trek.difficulty}`,
    imageUrl: (trek as any).coverImageUrl,
  });

  return {
    title,
    description,
    keywords: [
      trek.name,
      `${trek.name} trek`,
      `${trek.name} Nepal`,
      `Nepal trekking`,
      `${trek.difficulty} trek Nepal`,
    ],
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/treks/${trek.slug}`,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: `${SITE_URL}/treks/${trek.slug}`,
    },
  };
}
