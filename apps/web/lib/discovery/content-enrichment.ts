// lib/discovery/content-enrichment.ts
// AI-generate description, tagline, SEO title/description for a destination

import Anthropic from "@anthropic-ai/sdk";

export type EnrichedContent = {
  tagline: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  highlights: string[];
};

export async function enrichDestinationContent(opts: {
  name: string;
  province?: string;
  category?: string;
  elevation_m?: number;
  existingDescription?: string;
  wikipediaTitle?: string;
}): Promise<EnrichedContent> {
  const context = [
    `Name: ${opts.name}`,
    opts.province && `Province: ${opts.province}, Nepal`,
    opts.category && `Category: ${opts.category}`,
    opts.elevation_m && `Elevation: ${opts.elevation_m}m`,
    opts.wikipediaTitle && `Has Wikipedia article: ${opts.wikipediaTitle}`,
    opts.existingDescription && `Existing notes: ${opts.existingDescription.slice(0, 500)}`,
  ].filter(Boolean).join("\n");

  const prompt = `You are writing editorial travel content for Hideout Nepal, an independent travel discovery platform for Nepal. Brand voice: thoughtful, knowledgeable, factually accurate, no clickbait, treats readers as intelligent travelers.

Generate content for this destination in Nepal:
${context}

Use ONLY information that is plausibly true based on the inputs and common knowledge. If you don't know specific facts (exact history, exact altitude, specific religious significance), keep the description general but accurate. Do NOT invent specific dates, statistics, or details you're not certain about.

Output ONLY valid JSON with these keys (no markdown fences, no commentary):
{
  "tagline": "A single line of 8-15 words that captures the essence",
  "description": "180-280 word editorial description. Cover what it is, why it matters, what visitors experience. Factual tone. Use Nepali names/terms naturally where relevant.",
  "seoTitle": "55-60 character SEO title — include destination name + Nepal + key descriptor",
  "seoDescription": "150-160 character SEO description for search results. Lead with the most search-worthy info.",
  "highlights": ["3-5 short phrases of what makes this notable, each under 50 chars"]
}`;

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = resp.content.find((b) => b.type === "text");
  const text = (textBlock as any)?.text ?? "";
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in response");
  const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));

  return {
    tagline: parsed.tagline ?? "",
    description: parsed.description ?? "",
    seoTitle: parsed.seoTitle ?? `${opts.name} - Hideout Nepal`,
    seoDescription: parsed.seoDescription ?? "",
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
  };
}
