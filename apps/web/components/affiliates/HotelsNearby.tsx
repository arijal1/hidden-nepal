import { buildAffiliateUrl } from "@/lib/affiliates/buildUrl";
import { AffiliateCard } from "./AffiliateCard";

export type HotelsNearbyProps = {
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  latitude?: number | null;
  longitude?: number | null;
  searchQuery?: string;        // fallback if no coords
  bgImage?: string;
  title?: string;            // override default "Where to stay near X"
  subtitle?: string;         // override default subtitle
};

export function HotelsNearby({ contentType, contentId, contentSlug, contentName, latitude, longitude, searchQuery, bgImage, title, subtitle }: HotelsNearbyProps) {
  // Build URL — null if no coords + no search query, or env var missing
  const url = buildAffiliateUrl({
    partnerId: "booking",
    contentType,
    contentSlug,
    latitude: latitude ?? undefined,
    longitude: longitude ?? undefined,
    searchQuery: searchQuery ?? (latitude && longitude ? undefined : contentName),
  });

  if (!url) return null;

  const label = `hideoutnepal-${contentType}-${contentSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");

  return (
    <AffiliateCard
      partner="booking"
      partnerName="Booking.com"
      url={url}
      contentType={contentType}
      contentId={contentId}
      contentSlug={contentSlug}
      label={label}
      title={title ?? `Where to stay near ${contentName}`}
      subtitle={subtitle ?? "Compare guesthouses, hotels, and lodges"}
      bgImage={bgImage}
      description="Browse real-time prices and availability. Filter by guest reviews, distance, and amenities."
      ctaText="Find stays"
    />
  );
}
