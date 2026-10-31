// components/affiliates/HotelsCard.tsx
// SERVER component — builds the affiliate URL (needs server-only BOOKING_AFFILIATE_ID env var)
// then renders the client UI with click tracking.

import { buildAffiliateUrl } from "@/lib/affiliates/buildUrl";
import { HotelsCardClient } from "./HotelsCard.client";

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
  imageUrl?: string | null;
};

const STAY_TYPES = [
  { key: "all", label: "All stays", term: "" },
  { key: "guesthouse", label: "Guesthouses", term: "guest house" },
  { key: "boutique", label: "Boutique & heritage", term: "boutique heritage hotel" },
  { key: "homestay", label: "Homestays", term: "homestay" },
  { key: "budget", label: "Budget", term: "budget hostel" },
] as const;

export function HotelsCard(props: HotelsCardProps) {
  const place = props.contentName.split(",")[0];
  const hasCoords = !!(props.latitude && props.longitude);

  const build = (term: string) =>
    buildAffiliateUrl({
      partnerId: "booking",
      contentType: props.contentType,
      contentSlug: props.contentSlug,
      // Type chips use a text search ("homestay Pokhara"); the main button keeps the exact map search.
      latitude: term || !hasCoords ? undefined : props.latitude ?? undefined,
      longitude: term || !hasCoords ? undefined : props.longitude ?? undefined,
      searchQuery: term ? `${term} ${place}` : props.searchQuery ?? (hasCoords ? undefined : props.contentName),
    });

  const url = build("");
  if (!url) return null;

  const options: { key: string; label: string; url: string }[] = [];
  for (const t of STAY_TYPES) {
    if (!t.term) continue;
    const u = build(t.term);
    if (u) options.push({ key: t.key, label: t.label, url: u });
  }

  return (
    <HotelsCardClient
      url={url}
      options={options}
      imageUrl={props.imageUrl ?? undefined}
      contentType={props.contentType}
      contentId={props.contentId}
      contentSlug={props.contentSlug}
      contentName={props.contentName}
      title={props.title}
      subtitle={props.subtitle}
    />
  );
}
