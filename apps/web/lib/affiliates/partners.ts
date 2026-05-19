// Partner registry — add new partners here, they auto-work everywhere
export type PartnerType = "hotels" | "activities" | "tours" | "transport";

export type PartnerConfig = {
  id: string;
  name: string;
  type: PartnerType;
  aidEnvVar: string;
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
    buildUrl: ({ aid, label, latitude, longitude, searchQuery, checkin, checkout, adults = 2, rooms = 1 }) => {
      const base = "https://www.booking.com/searchresults.html";
      const params = new URLSearchParams({
        aid,
        label,
        selected_currency: "USD",
        group_adults: String(adults),
        no_rooms: String(rooms),
        group_children: "0",
      });
      if (latitude !== undefined && longitude !== undefined) {
        params.set("latitude", String(latitude));
        params.set("longitude", String(longitude));
        params.set("dest_type", "latlong");
      } else if (searchQuery) {
        params.set("ss", searchQuery);
      }
      if (checkin) params.set("checkin", checkin);
      if (checkout) params.set("checkout", checkout);
      return `${base}?${params.toString()}`;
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
  return process.env[partner.aidEnvVar] ?? null;
}
