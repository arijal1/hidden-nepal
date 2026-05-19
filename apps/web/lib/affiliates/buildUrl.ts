import { PARTNERS, getPartnerAid } from "./partners";

export type BuildAffiliateUrlOpts = {
  partnerId: string;
  contentType: "destination" | "trek" | "adventure" | "general";
  contentSlug: string;
  latitude?: number;
  longitude?: number;
  searchQuery?: string;
  checkin?: string;
  checkout?: string;
  adults?: number;
};

export function buildAffiliateUrl(opts: BuildAffiliateUrlOpts): string | null {
  const partner = PARTNERS[opts.partnerId];
  if (!partner) return null;
  const aid = getPartnerAid(opts.partnerId);
  if (!aid) return null;

  // Standardized tracking label so we know exactly which page drove revenue
  const label = `hideoutnepal-${opts.contentType}-${opts.contentSlug}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");

  return partner.buildUrl({
    aid,
    label,
    latitude: opts.latitude,
    longitude: opts.longitude,
    searchQuery: opts.searchQuery,
    checkin: opts.checkin,
    checkout: opts.checkout,
    adults: opts.adults,
  });
}
