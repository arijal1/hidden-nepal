"use client";

import { Shield, Home } from "lucide-react";
import { AffiliateZone, NotebookEntry } from "./AffiliateZone";

const SAFETYWING_REF = process.env.NEXT_PUBLIC_SAFETYWING_REF ?? "26541776";
const SAFETYWING_URL = `https://safetywing.com/nomad-insurance?referenceID=${SAFETYWING_REF}&utm_source=hideoutnepal&utm_medium=Ambassador&utm_campaign=trip-essentials`;

export type TripEssentialsClientProps = {
  bookingUrl: string | null;
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  title?: string;
  subtitle?: string;
  showInsurance?: boolean;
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

export function TripEssentialsClient({
  bookingUrl,
  contentType,
  contentSlug,
  contentName,
  title,
  subtitle,
  showInsurance = true,
  showHotels = true,
  compact = false,
}: TripEssentialsClientProps) {
  if (!showInsurance && (!showHotels || !bookingUrl)) return null;

  const displayName = contentName.split(",")[0];

  return (
    <AffiliateZone
      title={title ?? "The Traveler's Notebook"}
      subtitle={subtitle ?? `A few things we'd sort out before heading to ${displayName}`}
      compact={compact}
    >
      {showInsurance && (
        <NotebookEntry
          kicker="Insurance"
          partner="SafetyWing"
          accent="emerald"
          icon={<Shield className="w-5 h-5" strokeWidth={2.2} />}
          title="Get covered before you go"
          description="Altitude trekking, helicopter evacuation, and hospital care in Kathmandu - from ~$45/month. Cancel anytime."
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
          title={`Where to sleep near ${displayName}`}
          description="Compare guesthouses, hotels, and lodges with real-time prices, traveler reviews, and free cancellation on most stays."
          ctaText="Find stays"
          ctaUrl={bookingUrl}
          onTrack={() => trackClick("booking", contentType, contentSlug)}
        />
      )}
    </AffiliateZone>
  );
}
