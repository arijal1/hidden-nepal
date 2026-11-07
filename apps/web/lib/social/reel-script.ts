// Reel script generator: grounded strictly in our own destination data.
import Anthropic from "@anthropic-ai/sdk";

export type ReelSource = {
  name: string;
  tagline?: string | null;
  description?: string | null;
  province?: string | null;
  bestSeason?: string[] | null;
  slug: string;
};

export type ReelScript = {
  pillar: string;
  hook: string; // on-screen + spoken in the first 2 seconds
  voiceover: string[]; // short lines, one per shot
  shots: { photoQuery: string; onScreenText: string; seconds: number }[];
  cta: string;
  caption: string;
  hashtags: string[];
  factsUsed: string[]; // facts copied from the source text, for review
};

const PILLARS = ["hidden_in_plain_sight", "local_vs_tourist", "trek_reality", "nostalgia", "festival_in_30s", "best_time_quick"] as const;

export async function generateReelScript(src: ReelSource, pillar?: (typeof PILLARS)[number]): Promise<ReelScript> {
  const chosen = pillar ?? PILLARS[0];
  const prompt = `You write short-form video scripts (Instagram Reels / TikTok) for Hideout Nepal, voiced by a Nepali storyteller who speaks like a local friend: warm, direct, specific, never salesy.

PILLAR: ${chosen}
PLACE DATA (the ONLY facts you may use):
Name: ${src.name}
Province: ${src.province ?? "unknown"}
Tagline: ${src.tagline ?? ""}
Best season: ${(src.bestSeason ?? []).join("; ")}
Description: ${(src.description ?? "").slice(0, 2500)}

RULES
- Length 20-30 seconds total, 5-7 shots, each shot 3-5 seconds.
- First line is a pattern-interrupt hook under 9 words (a question, a surprising contrast, or a bold claim you can back with the data).
- Spoken lines must be short (max 14 words) and conversational.
- Use ONLY facts present in PLACE DATA. Never invent prices, distances, altitudes, dates, permit rules or opening hours. If you lack a fact, speak about feeling and experience instead.
- Do not state the province unless it appears in PLACE DATA.
- Each shot has a photoQuery (what to search on Wikimedia Commons, include the place name) and onScreenText (max 6 words).
- CTA: one line sending viewers to hideoutnepal.com or asking them to save/share.
- Caption: max 3 short lines, no hashtags inside. Hashtags: 5 relevant ones only.
- factsUsed: list the exact facts you relied on, copied from PLACE DATA.

Return ONLY JSON: {"pillar":"","hook":"","voiceover":[],"shots":[{"photoQuery":"","onScreenText":"","seconds":4}],"cta":"","caption":"","hashtags":[],"factsUsed":[]}`;

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1500,
    messages: [{ role: "user", content: prompt }],
  });
  const text = (resp.content.find((b) => b.type === "text") as { text?: string } | undefined)?.text ?? "";
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("No JSON in response");
  const parsed = JSON.parse(text.slice(a, b + 1)) as ReelScript;
  if (!parsed.hook || !Array.isArray(parsed.shots) || parsed.shots.length < 3) throw new Error("Script malformed");
  return parsed;
}
