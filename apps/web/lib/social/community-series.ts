// Client-safe definitions for the Weekly Community Post Series (Reddit, Facebook groups, newsletter).

export type CommunityEntityType = "destination" | "trek" | "festival" | "adventure";

export type CommunitySeriesId =
  | "beyond_ktm"
  | "trek_reality"
  | "festival_window"
  | "alternative_pick"
  | "seasonal_notes";

export type CommunityChannelId = "reddit" | "facebook_group" | "newsletter_note";

export interface CommunitySeriesDef {
  id: CommunitySeriesId;
  label: string;
  tagline: string;
  angle: string;
  recommendedFor: CommunityEntityType[];
  suggestedCommunities: string[];
}

export interface CommunityChannelDef {
  id: CommunityChannelId;
  label: string;
  platformLogKey: "reddit" | "facebook" | "community";
  linkPolicy: string;
  defaultCommunity: string;
  presets: string[];
}

export const COMMUNITY_SERIES: CommunitySeriesDef[] = [
  {
    id: "beyond_ktm",
    label: "Beyond Kathmandu & Pokhara",
    tagline: "Spotlight one lesser-known place with honest context and season tips.",
    angle: "Introduce a quieter Nepal place to travellers who only know Kathmandu, Pokhara and EBC. Share what it actually feels like, when to go, and one practical takeaway.",
    recommendedFor: ["destination"],
    suggestedCommunities: ["r/solotravel", "r/travel", "r/backpacking", "Nepal Travel Tips (FB)"],
  },
  {
    id: "trek_reality",
    label: "Trek Reality Check",
    tagline: "Grounded breakdown of days, elevation, difficulty and permits — zero hype.",
    angle: "Give an honest, practical overview of this trek: duration, elevation, difficulty, permits, best seasons and who it actually suits. Skip sales language.",
    recommendedFor: ["trek"],
    suggestedCommunities: ["r/Trekking", "r/hiking", "r/Nepal", "Trekking in Nepal (FB)"],
  },
  {
    id: "festival_window",
    label: "Coming Up in Nepal",
    tagline: "Timely heads-up on a festival or jatra with etiquette and viewing notes.",
    angle: "Help visitors already heading to Nepal time their trip around this festival or jatra. Explain where it happens, what to expect, and respectful etiquette.",
    recommendedFor: ["festival"],
    suggestedCommunities: ["r/Nepal", "r/travel", "r/solotravel", "Nepal Travel Tips (FB)"],
  },
  {
    id: "alternative_pick",
    label: "Quieter Alternative",
    tagline: "Thoughtful trade-offs for travellers looking off the main circuit.",
    angle: "Frame this place or route as a calmer alternative for travellers who want fewer crowds. Be honest about trade-offs (access, season, effort) using only the source data.",
    recommendedFor: ["destination", "trek", "adventure"],
    suggestedCommunities: ["r/solotravel", "r/backpacking", "r/Trekking", "Backpacking Nepal (FB)"],
  },
  {
    id: "seasonal_notes",
    label: "Field Notes & Q&A",
    tagline: "Short local dispatch ending with an open question that invites discussion.",
    angle: "Write a warm, first-person local note focused on why this place stands out right now and what catches visitors by surprise, closing with a genuine question for the thread.",
    recommendedFor: ["destination", "trek", "festival", "adventure"],
    suggestedCommunities: ["r/Nepal", "r/solotravel", "Nepal Travel Tips (FB)", "Weekly Newsletter"],
  },
];

export const COMMUNITY_CHANNELS: CommunityChannelDef[] = [
  {
    id: "reddit",
    label: "Reddit",
    platformLogKey: "reddit",
    linkPolicy: "No link in the main post body (avoids mod removal). Keep the hideoutnepal.com link in the optional follow-up comment only if someone asks.",
    defaultCommunity: "r/solotravel",
    presets: ["r/solotravel", "r/Nepal", "r/travel", "r/backpacking", "r/Trekking", "r/hiking"],
  },
  {
    id: "facebook_group",
    label: "Facebook Group",
    platformLogKey: "facebook",
    linkPolicy: "Short scannable paragraphs, pair with a licence-safe Wikimedia Commons photo + credit, and put the guide link in the first comment if group rules restrict links.",
    defaultCommunity: "Nepal Travel Tips (FB)",
    presets: ["Nepal Travel Tips (FB)", "Trekking in Nepal (FB)", "Backpacking Nepal (FB)", "Travel Nepal Community (FB)"],
  },
  {
    id: "newsletter_note",
    label: "Newsletter / Site Note",
    platformLogKey: "community",
    linkPolicy: "Editorial magazine tone ready for the weekly Hideout Nepal email or community update, linking directly to the full guide on hideoutnepal.com.",
    defaultCommunity: "Weekly Newsletter",
    presets: ["Weekly Newsletter", "Hideout Community Update"],
  },
];

export function entityPublicUrl(entityType: CommunityEntityType, slug: string): string {
  const segment =
    entityType === "destination" ? "destinations"
      : entityType === "trek" ? "treks"
      : entityType === "festival" ? "festivals"
      : "adventures";
  return `https://hideoutnepal.com/${segment}/${slug}`;
}
