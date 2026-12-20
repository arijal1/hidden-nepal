// Carousel script generator: 6 slides grounded strictly in our own destination data.
import Anthropic from "@anthropic-ai/sdk";
import { cleanScript, STYLE_RULES } from "@/lib/social/sanitize";
import type { ReelSource } from "./reel-script";

export type CarouselScript = {
  title: string; // internal label
  slides: { headline: string; body: string; photoQuery: string }[]; // slide 1 = hook, last = CTA
  caption: string;
  hashtags: string[];
  factsUsed: string[];
};

export async function generateCarouselScript(src: ReelSource): Promise<CarouselScript> {
  const prompt = `You write Instagram/Facebook carousels for Hideout Nepal, in the voice of a Nepali friend: warm, specific, never salesy.

PLACE DATA (the ONLY facts you may use):
Name: ${src.name}
Province: ${src.province ?? "unknown"}
Tagline: ${src.tagline ?? ""}
Best season: ${(src.bestSeason ?? []).join(", ")}
Description: ${(src.description ?? "").slice(0, 2500)}

RULES
- Exactly 6 slides. Slide 1 is the hook (a curiosity gap, max 9 words, no place-name-only titles). Slides 2-5 each carry ONE idea (headline max 8 words, body max 18 words). Slide 6 is a save/share call to action pointing to hideoutnepal.com.
- Use ONLY facts in PLACE DATA. Never invent prices, distances, altitudes, dates, permit rules or hours. No province unless it appears in PLACE DATA.
- Each slide has a photoQuery for Wikimedia Commons (include the place name; vary the subject slide to slide).
- Caption: 2-3 short lines, no hashtags inside. 5 hashtags.
- factsUsed: exact facts relied on, copied from PLACE DATA.

${STYLE_RULES}

Return ONLY JSON: {"title":"","slides":[{"headline":"","body":"","photoQuery":""}],"caption":"","hashtags":[],"factsUsed":[]}`;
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
  const parsed = JSON.parse(text.slice(a, b + 1)) as CarouselScript;
  if (!Array.isArray(parsed.slides) || parsed.slides.length < 4) throw new Error("Carousel malformed");
  return cleanScript(parsed);
}
