// Partner registry — add new partners here, they auto-work everywhere
export type PartnerType = "hotels" | "activities" | "tours" | "transport";

export type PartnerConfig = {
  id: string;
  name: string;
  type: PartnerType;
  aidEnvVar: string;
  /** Public fallback used when the env var is not set (affiliate IDs are visible in every link). */
  defaultAid?: string;
  buildUrl: (params: BuildUrlParams) => string;
  ctaLabel: string;
  description: string;
};

export type BuildUrlParams = {
  aid: string;
  label: string;
  latitude?: number;
  longitude?: number;
  searchQuery?: string;
  checkin?: string;
  checkout?: string;
  adults?: number;
  rooms?: number;
};

export const PARTNERS: Record<string, PartnerConfig> = {
  booking: {
    id: "booking",
    name: "Booking.com",
    type: "hotels",
    aidEnvVar: "BOOKING_AFFILIATE_ID",
    // Commission Junction, Booking.com APAC (advertiser 7854081): "<PID>-<LINK ID>". Deep link verified.
    defaultAid: "101756342-17293139",
    buildUrl: ({ aid, label, latitude, longitude, searchQuery, checkin, checkout, adults = 2, rooms = 1 }) => {
      const target = new URL("https://www.booking.com/searchresults.html");
      const q = target.searchParams;
      q.set("selected_currency", "USD");
      q.set("group_adults", String(adults));
      q.set("no_rooms", String(rooms));
      q.set("group_children", "0");
      if (latitude !== undefined && longitude !== undefined) {
        q.set("latitude", String(latitude));
        q.set("longitude", String(longitude));
        q.set("dest_type", "latlong");
      } else if (searchQuery) {
        q.set("ss", searchQuery);
      }
      if (checkin) q.set("checkin", checkin);
      if (checkout) q.set("checkout", checkout);
      // CJ tracking link; sid shows which page drove the sale in CJ reports.
      return `https://www.jdoqocy.com/click-${aid}?url=${encodeURIComponent(target.toString())}&sid=${encodeURIComponent(label.slice(0, 100))}`;
    },
    ctaLabel: "Find stays",
    description: "Compare hotels, guesthouses, and lodges",
  },
  // Future: add getyourguide, viator, klook here
};

// Get the AID from env at runtime
export function getPartnerAid(partnerId: string): string | null {
  const partner = PARTNERS[partnerId];
  if (!partner) return null;
  // A numeric-only env value is the old Booking.com aid and would break the CJ link, so only a "PID-LINKID" value overrides.
  const env = process.env[partner.aidEnvVar];
  return (env && /^\d+-\d+$/.test(env) ? env : null) || partner.defaultAid || null;
}
