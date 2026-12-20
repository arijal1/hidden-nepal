// lib/social/post-generator.ts
// Generate platform-specific social posts from destination/trek/adventure/festival data

import Anthropic from "@anthropic-ai/sdk";
import { cleanText, cleanHashtags, STYLE_RULES } from "@/lib/social/sanitize";
import { pickTemplate, getTemplateById, ContentTemplate } from "./templates";

const SITE_URL = "https://hideoutnepal.com";

export type GeneratorInput = {
  entityType: "destination" | "trek" | "adventure" | "festival";
  entitySlug: string;
  entityName: string;
  entityDescription?: string;
  entityTagline?: string;
  category?: string;
  province?: string;
  elevation_m?: number;
  coverImageUrl?: string;
  platform: "pinterest" | "instagram" | "reddit" | "facebook" | "youtube_shorts" | "tiktok" | "x";
  // Full entity object for template requirement checks
  entity?: any;
  // Optional: force a specific template. If omitted, auto-picks based on entity + recent usage.
  templateId?: string;
  // Recently-used template IDs for this entity (to avoid repetition)
  recentlyUsedTemplateIds?: string[];
};

export type GeneratedPost = {
  title: string;
  caption: string;
  hashtags: string[];
  subreddit?: string;
  fbGroupSuggestion?: string;
  imageAspectRatio: string;
  linkUrl: string;
  template: string;  // ID of the template used
  templateName: string;
  visualHook: string;     // Short punchy text (10-18 words) for image overlay
  visualSubtitle: string; // Optional supporting context (5-10 words)
};

// Per-platform constraints + prompt fragments
const PLATFORM_SPECS: Record<string, {
  aspect: string;
  titleMax: number;
  bodyMax: number;
  hashtagCount: number;
  guide: string;
}> = {
  pinterest: {
    aspect: "2:3",
    titleMax: 100,
    bodyMax: 500,
    hashtagCount: 8,
    guide: "Pinterest pins read like search-engine titles. Make the title a high-intent travel query (e.g. 'Hidden Hindu Temples Near Kathmandu'). Body should explain why it matters and what travelers will see. Use clear, specific keywords pinners would search.",
  },
  instagram: {
    aspect: "4:5",
    titleMax: 30,
    bodyMax: 1500,
    hashtagCount: 20,
    guide: "Instagram captions hook in first line (preview shows ~125 char). Lead with emotion or surprise. Tell a 2-3 sentence story. End with CTA (Save this for your Nepal trip / Tag your travel partner). Mix popular + niche hashtags.",
  },
  reddit: {
    aspect: "1:1",
    titleMax: 200,
    bodyMax: 800,
    hashtagCount: 0,
    guide: "Reddit posts are conversational and helpful, NEVER promotional. Title is a real question or interesting observation. Body shares useful info, mentions hideoutnepal.com only once if at all. Avoid hype, marketing speak, or hashtags. Sound like a real traveler. Suggest the best subreddit (e.g. r/Nepal, r/IndiaTravel, r/solotravel, r/travel).",
  },
  facebook: {
    aspect: "1:1",
    titleMax: 80,
    bodyMax: 600,
    hashtagCount: 5,
    guide: "Facebook posts work in travel groups. Conversational tone, ask a question to invite comments. Mention the destination naturally. Suggest a specific FB group type (e.g. 'Nepal Backpackers', 'Trekking in Himalayas').",
  },
  youtube_shorts: {
    aspect: "9:16",
    titleMax: 60,
    bodyMax: 200,
    hashtagCount: 5,
    guide: "YouTube Shorts titles are clickbait-y but honest. Body is a 30-60 sec script outline with 3-5 visual cues.",
  },
  tiktok: {
    aspect: "9:16",
    titleMax: 100,
    bodyMax: 300,
    hashtagCount: 8,
    guide: "TikTok captions are punchy, use trending hooks ('POV: you discover...' / 'Nobody talks about...'). Hashtags include broad + niche.",
  },
  x: {
    aspect: "16:9",
    titleMax: 80,
    bodyMax: 250,
    hashtagCount: 3,
    guide: "X (Twitter) posts under 280 chars. Sharp insight, surprising fact, or visual hook. Minimal hashtags. Link with UTM at the end.",
  },
};

export async function generatePost(input: GeneratorInput): Promise<GeneratedPost> {
  const spec = PLATFORM_SPECS[input.platform];
  if (!spec) throw new Error(`Unknown platform: ${input.platform}`);

  const linkUrl = `${SITE_URL}/${input.entityType === "destination" ? "destinations" : input.entityType + "s"}/${input.entitySlug}?utm_source=${input.platform}&utm_medium=social&utm_campaign=organic`;

  const context = [
    `Name: ${input.entityName}`,
    input.entityTagline && `Tagline: ${input.entityTagline}`,
    input.entityDescription && `Description: ${input.entityDescription.slice(0, 800)}`,
    input.category && `Category: ${input.category}`,
    input.province && `Province: ${input.province}, Nepal`,
    input.elevation_m && `Elevation: ${input.elevation_m}m`,
  ].filter(Boolean).join("\n");

  // Pick template
  let template = input.templateId ? (getTemplateById(input.templateId) ?? pickTemplate({ entity: input.entity ?? {}, entityType: input.entityType, recentlyUsedIds: input.recentlyUsedTemplateIds ?? [] })) : pickTemplate({ entity: input.entity ?? {}, entityType: input.entityType, recentlyUsedIds: input.recentlyUsedTemplateIds ?? [] });

  const prompt = `You are writing social media content for Hideout Nepal, an independent travel discovery platform for Nepal that curates editorial guides to destinations, treks, and cultural experiences. Brand voice: thoughtful, knowledgeable, no clickbait, no hype, treats readers as intelligent travelers. FACT RULES (strict): use ONLY facts present in the data provided below. Never invent or estimate prices, costs, distances, elevations, dates, hours, or province/district names. If a number is not in the data, leave it out. Never write 'best time' or cost claims unless the data states them. Hook in the first line, no filler, no 'Planning a trip to'. 

You're creating a ${input.platform.toUpperCase()} post about this place:
${context}

CONTENT TEMPLATE: "${template.name}"
${template.description}
- Voice: ${template.voice}
- Hook approach: ${template.hook}
- Structure: ${template.structure}

PLATFORM GUIDE: ${spec.guide}

CONSTRAINTS:
- Title: max ${spec.titleMax} characters
- Caption: max ${spec.bodyMax} characters
- Hashtags: exactly ${spec.hashtagCount} hashtags${spec.hashtagCount === 0 ? " (none — Reddit forbids hashtags)" : ""}
${input.platform === "reddit" ? "- Suggest the most relevant subreddit (e.g. r/Nepal, r/solotravel, r/travel, r/IndiaTravel, r/backpacking)" : ""}
${input.platform === "facebook" ? "- Suggest one specific Facebook group type (e.g. 'Nepal Backpackers')" : ""}

${STYLE_RULES}

Also generate a "visualHook" — a punchy 10-18 word headline-style phrase distilled from the caption, suitable for overlaying on a branded image. This should be the SINGLE most striking idea from the post, not a summary. Plus a "visualSubtitle" (5-10 words, optional context like attribution, season, or elevation).

Output ONLY valid JSON with these keys (no markdown fences, no commentary):
{
  "title": "...",
  "caption": "...",
  "visualHook": "...",
  "visualSubtitle": "...",
  "hashtags": ["...", "..."]${input.platform === "reddit" ? ',\n  "subreddit": "r/..."' : ""}${input.platform === "facebook" ? ',\n  "fbGroupSuggestion": "..."' : ""}
}`;

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 3000,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = resp.content.find((b) => b.type === "text");
  const text = (textBlock as any)?.text ?? "";

  // Robust JSON extraction
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in response");
  const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));

  // Pick best variant (default to first if AI gives bad index)
  const variants = Array.isArray(parsed.variants) && parsed.variants.length > 0 ? parsed.variants : [parsed];
  const bestIdx = typeof parsed.bestIndex === "number" && parsed.bestIndex < variants.length ? parsed.bestIndex : 0;
  const winner = variants[bestIdx] ?? variants[0];

  return {
    title: cleanText(winner.title) || input.entityName,
    caption: cleanText(winner.caption),
    hashtags: cleanHashtags(winner.hashtags, input.platform),
    subreddit: parsed.subreddit,
    fbGroupSuggestion: parsed.fbGroupSuggestion,
    imageAspectRatio: spec.aspect,
    linkUrl,
    template: template.id,
    templateName: template.name,
    visualHook: parsed.visualHook ?? input.entityName,
    visualSubtitle: parsed.visualSubtitle ?? "",
  };
}

// ─── CAROUSEL GENERATION ──────────────────────────────

export type CarouselSlide = {
  visualType: "quote" | "stat" | "fact" | "alert";
  hook: string;        // Main text on the card
  subtitle: string;    // Supporting detail
  imageUrl?: string;   // Branded card URL (filled in after build)
};

export type GeneratedCarousel = {
  caption: string;         // Single caption for the whole post
  hashtags: string[];
  slides: CarouselSlide[]; // 5-7 slides
  linkUrl: string;
  template: string;
  templateName: string;
};

export async function generateCarousel(input: Omit<GeneratorInput, "platform">): Promise<GeneratedCarousel> {
  const linkUrl = `${SITE_URL}/${input.entityType === "destination" ? "destinations" : input.entityType + "s"}/${input.entitySlug}?utm_source=instagram&utm_medium=carousel&utm_campaign=organic`;

  const context = [
    `Name: ${input.entityName}`,
    input.entityTagline && `Tagline: ${input.entityTagline}`,
    input.entityDescription && `Description: ${input.entityDescription.slice(0, 1500)}`,
    input.category && `Category: ${input.category}`,
    input.province && `Province: ${input.province}, Nepal`,
    input.elevation_m && `Elevation: ${input.elevation_m}m`,
  ].filter(Boolean).join("\n");

  // Pick template
  let template: ContentTemplate;
  if (input.templateId) {
    template = getTemplateById(input.templateId) ?? pickTemplate({
      entity: input.entity ?? {},
      entityType: input.entityType,
      recentlyUsedIds: input.recentlyUsedTemplateIds ?? [],
    });
  } else {
    template = pickTemplate({
      entity: input.entity ?? {},
      entityType: input.entityType,
      recentlyUsedIds: input.recentlyUsedTemplateIds ?? [],
    });
  }

  const prompt = `You are creating an INSTAGRAM CAROUSEL (5-slide swipeable post) for Hideout Nepal, an editorial travel platform. FACT RULES (strict): use ONLY facts present in the data provided below. Never invent or estimate prices, costs, distances, elevations, dates, hours, or province/district names. If a number is not in the data, leave it out. Never write 'best time' or cost claims unless the data states them. Hook in the first line, no filler, no 'Planning a trip to'. 

Place:
${context}

CONTENT TEMPLATE: "${template.name}"
- Voice: ${template.voice}
- Hook approach: ${template.hook}

A carousel works as a SEQUENCE that holds attention slide-to-slide. Structure:
- Slide 1: HOOK — punchy attention-grabber that makes them swipe
- Slide 2: CONTEXT — broader frame, why this matters
- Slide 3: SPECIFIC INSIGHT — concrete detail/fact
- Slide 4: PRACTICAL TIP — actionable info
- Slide 5: CALL TO ACTION — invite to learn more / save the post

Each slide needs:
- "hook": 10-18 words, the main statement on the slide (no period at end ok)
- "subtitle": 5-15 words, supporting context (optional)
- "visualType": one of "quote" | "stat" | "fact" | "alert" — pick what visually fits the slide content

${STYLE_RULES}

Also write ONE caption (300-800 chars) for the whole carousel + 20 hashtags.

Output ONLY valid JSON (no markdown, no commentary):
{
  "caption": "...",
  "hashtags": ["...", "..."],
  "slides": [
    {"visualType": "alert", "hook": "...", "subtitle": "..."},
    {"visualType": "quote", "hook": "...", "subtitle": "..."},
    {"visualType": "fact", "hook": "...", "subtitle": "..."},
    {"visualType": "stat", "hook": "...", "subtitle": "..."},
    {"visualType": "quote", "hook": "...", "subtitle": "..."}
  ]
}`;

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 2500,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = resp.content.find((b) => b.type === "text");
  const text = (textBlock as any)?.text ?? "";
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in carousel response");
  const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));

  return {
    caption: cleanText(parsed.caption),
    hashtags: cleanHashtags(parsed.hashtags),
    slides: Array.isArray(parsed.slides) ? parsed.slides.slice(0, 10).map((s: any) => ({ ...s, headline: cleanText(s?.headline), body: cleanText(s?.body), title: cleanText(s?.title), text: cleanText(s?.text) })) : [],
    linkUrl,
    template: template.id,
    templateName: template.name,
  };
}

