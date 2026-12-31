// lib/seo/schema.ts — Structured data generators for SEO
import type { Destination, Trek, Review } from "@/types";
import { CONTACT_PHONE_E164 } from "@/lib/contact";
import type { Festival } from "@/lib/supabase/queries/festivals";
import { buildCoverOgUrl } from "@/lib/seo/og-image";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";
const BRAND_NAME = "Hideout Nepal";

// ─── Organization (site-wide) ─────────────────────────
export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    image: `${SITE_URL}/og-hideout.jpg`,
    sameAs: [
      "https://www.instagram.com/hideoutnepal",
      "https://www.tiktok.com/@hideout.nepal",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: CONTACT_PHONE_E164,
      contactType: "customer service",
      areaServed: "Worldwide",
      availableLanguage: ["English", "Nepali"],
    },
    description: "Curated travel discovery platform for Nepal — destinations, treks, adventures, festivals, and trip planning.",
  };
}

// ─── Website (with search) ────────────────────────────
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND_NAME,
    url: SITE_URL,
    description: "Curated travel discovery platform for Nepal.",
    publisher: { "@type": "Organization", name: BRAND_NAME, url: SITE_URL },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

// ─── Tourist Attraction ───────────────────────────────
export function destinationSchema(destination: Destination) {
  const image = destination.galleryUrls?.[0] ?? destination.coverImageUrl ?? undefined;
  return {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: destination.name,
    description: destination.description,
    url: `${SITE_URL}/destinations/${destination.slug}`,
    ...(image ? { image } : {}),
    ...(destination.coordinates ? {
      geo: {
        "@type": "GeoCoordinates",
        latitude: destination.coordinates.lat,
        longitude: destination.coordinates.lng,
      },
    } : {}),
    address: {
      "@type": "PostalAddress",
      addressRegion: destination.province,
      addressCountry: "NP",
    },
    ...(destination.avgRating && destination.reviewCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: destination.avgRating,
            reviewCount: destination.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    touristType: "Adventure travelers, Backpackers, Trekkers, Cultural travelers",
  };
}

// ─── Trek (enhanced: TouristTrip with itinerary) ──────
export function trekSchema(trek: Trek) {
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: trek.name,
    description: trek.description,
    url: `${SITE_URL}/treks/${trek.slug}`,
    ...(trek.coverImageUrl ? { image: trek.coverImageUrl } : {}),
    touristType: "Trekkers, Adventure travelers",
    ...(trek.distanceKm
      ? {
          subjectOf: {
            "@type": "ExerciseAction",
            exerciseType: "Hiking",
            distance: { "@type": "QuantitativeValue", value: trek.distanceKm, unitCode: "KMT" },
          },
        }
      : {}),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: trek.durationDays ?? 1,
      itemListElement: [
        {
          "@type": "Place",
          name: trek.startPoint ?? "Start point",
          address: { "@type": "PostalAddress", addressCountry: "NP" },
        },
      ],
    },
  };
}

// ─── Adventure (TouristTrip) ──────────────────────────
export function adventureSchema(adv: {
  slug: string;
  name: string;
  description?: string | null;
  tagline?: string | null;
  coverImageUrl?: string | null;
  locationName?: string | null;
  province?: string | null;
  priceFromUsd?: number | null;
}) {
  const url = `${SITE_URL}/adventures/${adv.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: adv.name,
    description: adv.description ?? adv.tagline ?? `${adv.name} adventure experience in Nepal.`,
    url,
    ...(adv.coverImageUrl ? { image: adv.coverImageUrl } : {}),
    touristType: "Adventure travelers",
    ...(adv.locationName || adv.province
      ? {
          itinerary: {
            "@type": "ItemList",
            numberOfItems: 1,
            itemListElement: [
              {
                "@type": "Place",
                name: adv.locationName ?? adv.province ?? "Nepal",
                address: {
                  "@type": "PostalAddress",
                  ...(adv.province ? { addressRegion: adv.province } : {}),
                  addressCountry: "NP",
                },
              },
            ],
          },
        }
      : {}),
    ...(adv.priceFromUsd && adv.priceFromUsd > 0
      ? {
          offers: {
            "@type": "Offer",
            url,
            price: String(adv.priceFromUsd),
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
  };
}

// ─── Festival (Event schema) ──────────────────────────
export function festivalSchema(festival: Festival) {
  const url = `${SITE_URL}/festivals/${festival.slug}`;
  const region = festival.primaryRegion ?? "Nepal";
  const image = festival.coverImageUrl
    ? festival.coverImageUrl
    : `${buildCoverOgUrl({ kicker: "Festival", title: festival.name, subtitle: region })}`;
  return {
    "@context": "https://schema.org",
    "@type": "Festival",
    name: festival.name,
    ...(festival.nameNepali ? { alternateName: festival.nameNepali } : {}),
    description: festival.description ?? festival.tagline ?? `${festival.name} festival in Nepal.`,
    ...(festival.startDate ? { startDate: festival.startDate, endDate: festival.endDate ?? festival.startDate } : {}),
    url,
    image: [image],
    location: {
      "@type": "Place",
      name: region,
      address: { "@type": "PostalAddress", addressCountry: "NP", addressRegion: region },
    },
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    organizer: { "@type": "Organization", name: BRAND_NAME, url: SITE_URL },
    performer: { "@type": "PerformingGroup", name: `Local communities and ritual performers, ${region}` },
    // Public festival, free to watch. Some events may charge for seats or guided tours.
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      url,
      price: "0",
      priceCurrency: "NPR",
      availability: "https://schema.org/InStock",
      ...(festival.startDate ? { validFrom: festival.startDate } : {}),
    },
  };
}

// ─── Breadcrumb ───────────────────────────────────────
export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// ─── FAQ ──────────────────────────────────────────────
export function faqSchema(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
