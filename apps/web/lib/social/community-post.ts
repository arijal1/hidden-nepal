// Server-only generator for the Weekly Community Post Series (Reddit, Facebook groups, newsletter).
// Strictly grounded in our own database records — zero invented prices, distances, permits or coordinates.
import Anthropic from "@anthropic-ai/sdk";
import { cleanText, STYLE_RULES } from "@/lib/social/sanitize";
import {
  COMMUNITY_CHANNELS,
  COMMUNITY_SERIES,
  entityPublicUrl,
  type CommunityChannelId,
  type CommunityEntityType,
  type CommunitySeriesId,
} from "@/lib/social/community-series";

export interface CommunitySource {
  entityType: CommunityEntityType;
  slug: string;
  name: string;
  province?: string | null;
  tagline?: string | null;
  description?: string | null;
  bestSeason?: string[] | null;
  extraFacts?: string[];
}

export interface GeneratedCommunityPost {
  title: string;
  body: string;
  followUpComment: string;
  photoQuery: string;
  factsUsed: string[];
}

export function buildCommunitySourceText(src: CommunitySource): string {
  const lines = [
    `Type: ${src.entityType}`,
    `Name: ${src.name}`,
    src.province ? `Province / Region: ${src.province}` : "",
    src.tagline ? `Tagline: ${src.tagline}` : "",
    src.bestSeason?.length ? `Best season: ${src.bestSeason.join(", ")}` : "",
    ...(src.extraFacts ?? []),
    src.description ? `Description: ${src.description.slice(0, 3500)}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

export async function generateCommunityPost(
  src: CommunitySource,
  opts: {
    series: CommunitySeriesId;
    channel: CommunityChannelId;
    communityName?: string;
  }
): Promise<GeneratedCommunityPost> {
  const series = COMMUNITY_SERIES.find((s) => s.id === opts.series) ?? COMMUNITY_SERIES[0];
  const channel = COMMUNITY_CHANNELS.find((c) => c.id === opts.channel) ?? COMMUNITY_CHANNELS[0];
  const target = (opts.communityName ?? channel.defaultCommunity).trim() || channel.defaultCommunity;
  const pageUrl = entityPublicUrl(src.entityType, src.slug);

  const channelInstructions =
    channel.id === "reddit"
      ? `TARGET: Reddit (${target}).
- Write like a real Nepali traveller sharing helpful notes with the subreddit, NOT a brand account.
- Title: specific, curious, human, under 110 characters. No clickbait, no ALL CAPS, no emojis.
- Body: 140 to 240 words across 3 to 4 short paragraphs. Do NOT include any URL or mention Hideout Nepal in the main body (so moderators never flag it as self-promotion).
- End the body with one genuine, low-key question that invites travellers to share experiences or ask about planning.
- followUpComment: 2 short sentences to reply ONLY if someone asks for a route/map/full guide, naturally referencing ${pageUrl}.`
      : channel.id === "facebook_group"
      ? `TARGET: Facebook travel group (${target}).
- Warm, friendly, practical tone suitable for travellers planning a Nepal trip.
- Title: short opening hook line (under 90 characters).
- Body: 110 to 190 words across 3 short paragraphs. Do NOT put links in the main body; end with a helpful question inviting comments.
- followUpComment: 1 to 2 friendly lines to post as the first comment linking to ${pageUrl}.`
      : `TARGET: Hideout Nepal weekly newsletter / community update (${target}).
- Crisp travel-magazine tone: observant, grounded, personal.
- Title: clear editorial subject line under 80 characters.
- Body: 130 to 210 words across 3 short paragraphs, ending with a natural pointer to the full page at ${pageUrl}.
- followUpComment: short 1-sentence social share teaser pointing to ${pageUrl}.`;

  const prompt = `You write weekly value-first community posts for Hideout Nepal (an independent Nepal travel discovery project run from Nepal).

SERIES: ${series.label}
ANGLE: ${series.angle}

${channelInstructions}

SOURCE DATA (the ONLY facts you may use):
${buildCommunitySourceText(src)}

FACT & VOICE RULES (strict)
- Use ONLY facts explicitly present in SOURCE DATA. Never invent prices, distances, altitudes, driving times, permit rules, dates, or bus routes. If a detail is not in SOURCE DATA, leave it out.
- Never mention a province unless it appears in SOURCE DATA.
- Sound like a real person who knows Nepal well — never promotional, never robotic, never AI-sounding.
- photoQuery: a clean Wikimedia Commons search query including the place name.
- factsUsed: 3 to 6 short exact facts copied from SOURCE DATA that this post relies on.

${STYLE_RULES}

Return ONLY JSON: {"title":"","body":"","followUpComment":"","photoQuery":"","factsUsed":[]}`;

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1800,
    messages: [{ role: "user", content: prompt }],
  });

  const text = (resp.content.find((b) => b.type === "text") as { text?: string } | undefined)?.text ?? "";
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("No JSON in response");

  const parsed = JSON.parse(text.slice(a, b + 1)) as GeneratedCommunityPost;
  if (!parsed.title || !parsed.body) throw new Error("Generated post was incomplete");

  return {
    title: cleanText(parsed.title),
    body: cleanText(parsed.body),
    followUpComment: cleanText(parsed.followUpComment || `Full notes and map here if helpful: ${pageUrl}`),
    photoQuery: cleanText(parsed.photoQuery || `${src.name} Nepal`),
    factsUsed: Array.isArray(parsed.factsUsed) ? parsed.factsUsed.map(cleanText).filter(Boolean) : [],
  };
}
