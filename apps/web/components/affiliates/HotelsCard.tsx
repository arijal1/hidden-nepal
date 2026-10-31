// components/affiliates/HotelsCard.tsx
// SERVER component — builds the affiliate URL (needs server-only BOOKING_AFFILIATE_ID env var)
// then renders the client UI with click tracking.

import { buildAffiliateUrl } from "@/lib/affiliates/buildUrl";
import { HotelsCardClient } from "./HotelsCard.client";
import { CjBanner } from "./CjBanner";

export type HotelsCardProps = {
  contentType: "destination" | "trek" | "adventure";
  contentId?: string;
  contentSlug: string;
  contentName: string;
  latitude?: number | null;
  longitude?: number | null;
  searchQuery?: string;
  title?: string;
  subtitle?: string;
};

export function HotelsCard(props: HotelsCardProps) {
  const url = buildAffiliateUrl({
    partnerId: "booking",
    contentType: props.contentType,
    contentSlug: props.contentSlug,
    latitude: props.latitude ?? undefined,
    longitude: props.longitude ?? undefined,
    searchQuery: props.searchQuery ?? (props.latitude && props.longitude ? undefined : props.contentName),
  });

  if (!url) return null;

  return (
    <>
      <HotelsCardClient
        url={url}
        contentType={props.contentType}
        contentId={props.contentId}
        contentSlug={props.contentSlug}
        contentName={props.contentName}
        title={props.title}
        subtitle={props.subtitle}
      />
      <CjBanner contentType={props.contentType} contentSlug={props.contentSlug} />
    </>
  );
}
