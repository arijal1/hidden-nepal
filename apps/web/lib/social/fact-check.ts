// Fact-check for social copy: every claim must be supported by the destination's own data.
import Anthropic from "@anthropic-ai/sdk";

export type FactSource = { name: string; tagline?: string | null; description?: string | null; province?: string | null; bestSeason?: string[] | null };
export type ClaimResult = { claim: string; status: "supported" | "unsupported" | "contradicted"; note: string };
export type FactCheck = { ok: boolean; claims: ClaimResult[]; flaggedTokens: string[] };

const sourceText = (s: FactSource) =>
  [s.name, s.tagline, s.province && `Province: ${s.province}`, s.bestSeason?.length ? `Best season: ${s.bestSeason.join("; ")}` : "", s.description].filter(Boolean).join("\n");

/** Cheap deterministic pass: numbers and capitalised names in the copy that never appear in the source. */
export function flagTokens(texts: string[], src: FactSource): string[] {
  const hay = sourceText(src).toLowerCase();
  const flagged = new Set<string>();
  for (const t of texts) {
    for (const m of t.match(/\d[\d,.]*\s?(?:m|km|ft|°c|c|%|nrs|npr|rs|usd|\$|days?|hours?|hrs?)?/gi) ?? []) {
      const num = m.replace(/[^\d.]/g, "");
      if (num && !hay.replace(/,/g, "").includes(num)) flagged.add(m.trim());
    }
    // proper nouns not at sentence start
    for (const m of t.matchAll(/(?<=[a-z,;:]\s)([A-Z][a-z]{3,}(?:\s[A-Z][a-z]{3,})*)/g)) {
      if (!hay.includes(m[1].toLowerCase())) flagged.add(m[1]);
    }
  }
  return [...flagged].slice(0, 20);
}

export async function factCheck(texts: string[], src: FactSource): Promise<FactCheck> {
  const copy = texts.map((t) => t.trim()).filter(Boolean);
  const flaggedTokens = flagTokens(copy, src);
  const prompt = `You are a strict fact-checker for travel social media copy. Compare the COPY against the SOURCE only. Do not use outside knowledge to approve anything.

SOURCE (the only truth):
${sourceText(src).slice(0, 9000)}

COPY (each line is separate text from a post):
${copy.map((t, i) => `${i + 1}. ${t}`).join("\n")}

For every factual claim in the COPY (places, numbers, seasons, locations, history, activities, distances, prices), return one entry:
- "supported": the SOURCE states it or clearly implies it
- "unsupported": the SOURCE does not mention it (even if it might be true)
- "contradicted": the SOURCE says something different
Ignore pure opinion/feeling and calls to action. Keep "claim" short (copied wording). "note" is one short sentence citing the SOURCE or saying what is missing.

Return ONLY JSON: {"claims":[{"claim":"","status":"supported","note":""}]}`;
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const resp = await client.messages.create({ model: "claude-haiku-4-5-20251001", max_tokens: 2000, messages: [{ role: "user", content: prompt }] });
  const text = (resp.content.find((b) => b.type === "text") as { text?: string } | undefined)?.text ?? "";
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("Fact-check returned no JSON");
  const claims = (JSON.parse(text.slice(a, b + 1)).claims ?? []) as ClaimResult[];
  const ok = claims.every((c) => c.status === "supported") && flaggedTokens.length === 0;
  return { ok, claims, flaggedTokens };
}
