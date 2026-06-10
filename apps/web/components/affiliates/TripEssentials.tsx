// components/affiliates/TripEssentials.tsx
// Drop this into any trek/adventure/destination detail page.
// Renders the Traveler's Notebook section with insurance + lodging + (future) activities.
"use client";

import { Shield, Home, Compass } from "lucide-react";
import { AffiliateZone, NotebookEntry } from "./AffiliateZone";
import { buildAffiliateUrl } from "@/lib/affiliates/buildUrl";

const SAFETYWING_REF = process.env.NEXT_PUBLIC_SAFETYWING_REF ?? "26541776";
const SAFETYWING_URL = `https://safetywing.com/nomad-insurance?referenceID=${SAFETYWING_REF}&utm_source=hideoutnepal&utm_medium=Ambassador&utm_campaign=trip-essentials`;

export type TripEssentialsProps = {
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  latitude?: number | null;
  longitude?: number | null;
  /** Override default zone title */
  title?: string;
  /** Override default zone subtitle */
  subtitle?: string;
  /** Hide insurance card if not relevant */
  showInsurance?: boolean;
  /** Hide hotels card if not relevant */
  showHotels?: boolean;
  compact?: boolean;
};

function trackClick(partner: string, contentType: string, contentSlug: string) {
  const label = `hideoutnepal-${contentType}-${contentSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  fetch("/api/affiliates/click", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ partner, contentType, contentSlug, label }),
    keepalive: true,
  }).catch(() => {});
}

export function TripEssentials({
  contentType,
  contentId,
  contentSlug,
  contentName,
  latitude,
  longitude,
  title,
  subtitle,
  showInsurance = true,
  showHotels = true,
  compact = false,
}: TripEssentialsProps) {
  const bookingUrl = buildAffiliateUrl({
    partnerId: "booking",
    contentType,
    contentSlug,
    latitude: latitude ?? undefined,
    longitude: longitude ?? undefined,
    searchQuery: latitude && longitude ? undefined : contentName,
  });

  // If nothing to show, render nothing
  if (!showInsurance && (!showHotels || !bookingUrl)) return null;

  return (
    <AffiliateZone
      title={title ?? "The Traveler's Notebook"}
      subtitle={subtitle ?? `Three things we'd sort out before heading to ${contentName.split(",")[0]}`}
      compact={compact}
    >
      {showInsurance && (
        <NotebookEntry
          kicker="Insurance"
          partner="SafetyWing"
          accent="emerald"
          icon={<Shield className="w-5 h-5" strokeWidth={2.2} />}
          title="Get covered before you go"
          description="Altitude trekking, helicopter evacuation, and hospital care in Kathmandu — from ~$45/month. Cancel anytime."
          ctaText="Get a quote"
          ctaUrl={SAFETYWING_URL}
          onTrack={() => trackClick("safetywing", contentType, contentSlug)}
        />
      )}

      {showHotels && bookingUrl && (
        <NotebookEntry
          kicker="Stay"
          partner="Booking.com"
          accent="sky"
          icon={<Home className="w-5 h-5" strokeWidth={2.2} />}
          title={`Where to sleep near ${contentName.split(",")[0]}`}
          description="Compare guesthouses, hotels, and lodges with real-time prices, traveler reviews, and free cancellation on most stays."
          ctaText="Find stays"
          ctaUrl={bookingUrl}
          onTrack={() => trackClick("booking", contentType, contentSlug)}
        />
      )}

      {/* Placeholder for future affiliates (Klook/GetYourGuide etc.) — uncomment when IDs come through
      <NotebookEntry
        kicker="Activities"
        partner="GetYourGuide"
        accent="rose"
        icon={<Compass className="w-5 h-5" strokeWidth={2.2} />}
        title="Day tours & local guides"
        description="Bookable experiences with free cancellation and verified reviews."
        ctaText="Browse activities"
        ctaUrl="#"
      />
      */}
    </AffiliateZone>
  );
}
