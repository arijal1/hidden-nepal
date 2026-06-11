// components/affiliates/TripEssentials.tsx
// SERVER component — builds booking.com URL (server-only env var) + renders client UI
import { buildAffiliateUrl } from "@/lib/affiliates/buildUrl";
import { TripEssentialsClient } from "./TripEssentials.client";

export type TripEssentialsProps = {
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  latitude?: number | null;
  longitude?: number | null;
  title?: string;
  subtitle?: string;
  showInsurance?: boolean;
  showHotels?: boolean;
  compact?: boolean;
};

export function TripEssentials(props: TripEssentialsProps) {
  const bookingUrl = buildAffiliateUrl({
    partnerId: "booking",
    contentType: props.contentType,
    contentSlug: props.contentSlug,
    latitude: props.latitude ?? undefined,
    longitude: props.longitude ?? undefined,
    searchQuery: props.latitude && props.longitude ? undefined : props.contentName,
  });

  return (
    <TripEssentialsClient
      bookingUrl={bookingUrl}
      contentType={props.contentType}
      contentId={props.contentId}
      contentSlug={props.contentSlug}
      contentName={props.contentName}
      title={props.title}
      subtitle={props.subtitle}
      showInsurance={props.showInsurance}
      showHotels={props.showHotels}
      compact={props.compact}
    />
  );
}
