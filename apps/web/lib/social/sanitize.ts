// Central text hygiene + pre-publish checks for every social post (captions, reels, carousels).
// Goal: nothing with stray symbols, broken characters, placeholders or empty copy ever goes out.

const MAX_CAPTION: Record<string, number> = { instagram: 2200, facebook: 5000, tiktok: 2200, x: 280, twitter: 280, reddit: 10000, pinterest: 500 };
const MAX_HASHTAGS: Record<string, number> = { instagram: 15, facebook: 8, tiktok: 8, x: 3, twitter: 3, reddit: 0, pinterest: 10 };

/** Normalise one piece of copy. Keeps real line breaks, removes junk. */
export function cleanText(input: unknown): string {
  let s = typeof input === "string" ? input : "";
  s = s.normalize("NFC");
  s = s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060\uFEFF\u00AD]/g, "") // zero-width / bidi / soft hyphen
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "") // control chars
    .replace(/\uFFFD/g, "") // replacement char (mojibake)
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201F]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\s*[\u2014\u2015]\s*/g, ", ") // em dash reads as AI-written; use a comma
    .replace(/\s*\u2013\s*/g, " to ") // en dash used for ranges
    .replace(/\u00A0/g, " ")
    .replace(/(\*\*|__|`{1,3}|~~)/g, "") // markdown leftovers
    .replace(/^\s{0,3}#{1,6}\s+/gm, "") // markdown headings (not hashtags: those have no space after #)
    .replace(/^\s*[-*\u2022]\s+/gm, "") // bullet markers
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\s+([,.!?;:])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/([!?])\1+/g, "$1")
    .trim();
  return s;
}

/** One hashtag: letters/digits/underscore only, no symbols, leading #. Returns "" if unusable. */
export function cleanHashtag(tag: unknown): string {
  const raw = typeof tag === "string" ? tag : "";
  const body = raw.normalize("NFC").replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
  if (body.length < 2 || body.length > 30 || /^\d+$/.test(body)) return "";
  return "#" + body;
}

export function cleanHashtags(tags: unknown, platform = "instagram"): string[] {
  const list = Array.isArray(tags) ? tags : typeof tags === "string" ? tags.split(/[\s,]+/) : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of list) {
    const h = cleanHashtag(t);
    if (h && !seen.has(h.toLowerCase())) { seen.add(h.toLowerCase()); out.push(h); }
  }
  return out.slice(0, MAX_HASHTAGS[platform] ?? 8);
}

const PLACEHOLDER = /(\[(?:\s*)(?:insert|place|name|todo|tbd)[^\]]*\]|\{\{.*?\}\}|lorem ipsum|\bTBD\b|\bTODO\b|undefined|\bnull\b|\[object Object\])/i;

export type PreflightResult = { ok: boolean; problems: string[]; caption: string; hashtags: string[] };

/** Final gate before anything is published. Returns cleaned copy + a list of blocking problems. */
export function preflight(post: { platform?: string | null; caption?: string | null; hashtags?: unknown; title?: string | null }): PreflightResult {
  const platform = (post.platform ?? "instagram").toLowerCase();
  const caption = cleanText(post.caption);
  const hashtags = cleanHashtags(post.hashtags, platform);
  const problems: string[] = [];

  if (caption.length < 15) problems.push("Caption is empty or too short");
  if (PLACEHOLDER.test(caption)) problems.push("Caption contains placeholder text");
  const max = MAX_CAPTION[platform] ?? 2200;
  const total = caption.length + hashtags.join(" ").length + 2;
  if (total > max) problems.push(`Caption too long for ${platform} (${total}/${max})`);
  if (/[^\x00-\u{10FFFF}]/u.test(caption)) problems.push("Caption has invalid characters");
  const letters = (caption.match(/\p{L}/gu) ?? []).length;
  if (caption.length > 0 && letters / caption.length < 0.5) problems.push("Caption is mostly symbols");
  if (/(.)\1{5,}/.test(caption)) problems.push("Caption has a repeated-character glitch");
  const lastLine = caption.split("\n").filter(Boolean).pop() ?? "";
  if (/[,;:]$/.test(lastLine) || /\b(and|or|the|a|to|of|in|with)$/i.test(lastLine)) problems.push("Caption looks cut off");
  return { ok: problems.length === 0, problems, caption, hashtags };
}

/** Clean every text field of a generated reel/carousel script in place-safe fashion. */
export function cleanScript<T extends Record<string, any>>(s: T): T {
  const out: any = { ...s };
  for (const k of ["hook", "cta", "caption", "title"]) if (typeof out[k] === "string") out[k] = cleanText(out[k]);
  if (Array.isArray(out.voiceover)) out.voiceover = out.voiceover.map(cleanText).filter(Boolean);
  if (Array.isArray(out.shots)) out.shots = out.shots.map((x: any) => ({ ...x, onScreenText: cleanText(x.onScreenText), photoQuery: cleanText(x.photoQuery) }));
  if (Array.isArray(out.slides)) out.slides = out.slides.map((x: any) => ({ ...x, headline: cleanText(x.headline), body: cleanText(x.body), photoQuery: cleanText(x.photoQuery) }));
  if (Array.isArray(out.hashtags)) out.hashtags = cleanHashtags(out.hashtags);
  return out as T;
}

export const STYLE_RULES = `STYLE RULES (strict)
- Plain text only: no markdown, no asterisks, no bullet symbols, no em dashes or en dashes, no emoji strings longer than 2.
- Use straight quotes. Write seasons as natural words ("spring and autumn", "October to November"), never copy list separators like ";".
- Every sentence complete. No placeholders, no ellipsis filler, no hashtags inside the caption body.
- Short, concrete, human. No cliches like "hidden gem", "bucket list", "breathtaking", "nestled".`;
