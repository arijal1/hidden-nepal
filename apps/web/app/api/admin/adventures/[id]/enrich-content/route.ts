import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();

  const { data: adv, error } = await supabase
    .from("adventures")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !adv) return Response.json({ error: "Adventure not found" }, { status: 404 });

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "true";

  try {
    const context = [
      `Name: ${adv.name}`,
      adv.type && `Type: ${adv.type}`,
      adv.location_name && `Location: ${adv.location_name}`,
      adv.province && `Province: ${adv.province}, Nepal`,
      adv.difficulty && `Difficulty: ${adv.difficulty}`,
      adv.duration_label && `Duration: ${adv.duration_label}`,
      adv.price_from && `Price from: ${adv.currency ?? "USD"} ${adv.price_from}`,
      adv.min_age && `Min age: ${adv.min_age}`,
      adv.description && `Existing notes: ${adv.description.slice(0, 400)}`,
    ].filter(Boolean).join("\n");

    const prompt = `You are writing editorial content for Hideout Nepal, a thoughtful travel discovery platform for Nepal. Brand voice: factually accurate, treats readers as intelligent travelers, no hype, no clichés.

Generate content for this ADVENTURE/EXPERIENCE in Nepal:
${context}

Use ONLY information that is plausibly true based on inputs and common knowledge of adventure activities in Nepal. Don't invent specific facts.

Output ONLY valid JSON (no markdown, no commentary):
{
  "tagline": "8-15 word line that captures the essence",
  "description": "200-300 word editorial description. Cover what the activity is, the experience, why this location, who it's for. Factual tone.",
  "highlights": ["4-6 short phrases of what makes this notable, each under 60 chars"],
  "whatsIncluded": ["6-10 things typically included for this activity type, each under 50 chars"],
  "whatsExcluded": ["3-5 things NOT included that guests pay extra for, each under 50 chars"],
  "whatToBring": ["5-8 specific items guests should bring, each under 50 chars"],
  "warnings": ["2-4 safety notes or restrictions for this activity, each under 80 chars"],
  "seoTitle": "55-60 char SEO title",
  "seoDescription": "150-160 char SEO description"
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
    if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in response");
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));

    const updates: any = {};
    if (force || !adv.tagline) updates.tagline = parsed.tagline;
    if (force || !adv.description || adv.description.length < 150) updates.description = parsed.description;
    if (force || !adv.highlights || adv.highlights.length === 0) updates.highlights = parsed.highlights ?? [];
    if (force || !adv.whats_included || adv.whats_included.length === 0) updates.whats_included = parsed.whatsIncluded ?? [];
    if (force || !adv.whats_excluded || adv.whats_excluded.length === 0) updates.whats_excluded = parsed.whatsExcluded ?? [];
    if (force || !adv.what_to_bring || adv.what_to_bring.length === 0) updates.what_to_bring = parsed.whatToBring ?? [];
    if (force || !adv.warnings || adv.warnings.length === 0) updates.warnings = parsed.warnings ?? [];
    if (force || !adv.seo_title) updates.seo_title = parsed.seoTitle;
    if (force || !adv.seo_description) updates.seo_description = parsed.seoDescription;

    if (Object.keys(updates).length === 0) {
      return Response.json({ success: false, message: "All fields already populated. Use ?force=true to overwrite." });
    }

    const { error: uErr } = await supabase.from("adventures").update(updates).eq("id", id);
    if (uErr) return Response.json({ error: uErr.message }, { status: 500 });

    try {
      if (adv.slug) revalidatePath(`/adventures/${adv.slug}`);
      revalidatePath("/adventures");
    } catch {}

    return Response.json({ success: true, updatedFields: Object.keys(updates), generated: parsed });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
