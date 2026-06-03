import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();
  const { data: f, error } = await supabase.from("festivals").select("*").eq("id", id).single();
  if (error || !f) return Response.json({ error: "Festival not found" }, { status: 404 });

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "true";

  try {
    const context = [
      `Name: ${f.name}`,
      f.name_nepali && `Nepali: ${f.name_nepali}`,
      f.festival_type && `Type: ${f.festival_type}`,
      f.season && `Season: ${f.season}`,
      f.is_jatra && "This is a Jatra (street procession festival)",
      f.is_kathmandu_valley && "Celebrated mainly in Kathmandu Valley",
      f.primary_region && `Primary region: ${f.primary_region}`,
      f.description && `Existing notes: ${f.description.slice(0, 400)}`,
    ].filter(Boolean).join("\n");

    const prompt = `You are writing editorial content for Hideout Nepal, a thoughtful travel discovery platform for Nepal. Brand voice: respectful of culture and religion, factually grounded, treats readers as intelligent travelers. No clichés or exoticization.

Generate content for this FESTIVAL in Nepal:
${context}

Use ONLY information that is factually true about the festival based on common knowledge. Don't invent specific facts.

Output ONLY valid JSON (no markdown, no commentary):
{
  "tagline": "8-15 word essence of the festival",
  "description": "200-300 word editorial intro: what is this festival, when does it happen, who celebrates it, what does it mean.",
  "fullStory": "500-800 word deeper piece: mythology/history, what happens during the festival (rituals, processions, food), how it's actually experienced today, what makes it meaningful.",
  "culturalNotes": "150-250 word context: religious/social significance, why this matters in Nepali life, regional or community variations if relevant.",
  "touristIntents": ["3-5 short phrases describing what kind of traveler this suits, each under 50 chars"],
  "bestFor": ["3-5 experiences this offers (photography / ritual observation / cultural immersion / etc), each under 40 chars"],
  "etiquetteDos": ["4-6 specific things visitors should do, each under 80 chars"],
  "etiquetteDonts": ["4-6 specific things to avoid, each under 80 chars"],
  "seoTitle": "55-60 char SEO title",
  "seoDescription": "150-160 char SEO description"
}`;

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const resp = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
    });
    const textBlock = resp.content.find((b) => b.type === "text");
    const text = (textBlock as any)?.text ?? "";
    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd < 0) throw new Error("No JSON in response");
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));

    const updates: any = {};
    if (force || !f.tagline) updates.tagline = parsed.tagline;
    if (force || !f.description || f.description.length < 150) updates.description = parsed.description;
    if (force || !f.full_story || f.full_story.length < 300) updates.full_story = parsed.fullStory;
    if (force || !f.cultural_notes || f.cultural_notes.length < 100) updates.cultural_notes = parsed.culturalNotes;
    if (force || !f.tourist_intents || f.tourist_intents.length === 0) updates.tourist_intents = parsed.touristIntents ?? [];
    if (force || !f.best_for || f.best_for.length === 0) updates.best_for = parsed.bestFor ?? [];
    if (force || !f.etiquette_dos || f.etiquette_dos.length === 0) updates.etiquette_dos = parsed.etiquetteDos ?? [];
    if (force || !f.etiquette_donts || f.etiquette_donts.length === 0) updates.etiquette_donts = parsed.etiquetteDonts ?? [];
    if (force || !f.seo_title) updates.seo_title = parsed.seoTitle;
    if (force || !f.seo_description) updates.seo_description = parsed.seoDescription;

    if (Object.keys(updates).length === 0) {
      return Response.json({ success: false, message: "All fields already populated. Use ?force=true to overwrite." });
    }

    const { error: uErr } = await supabase.from("festivals").update(updates).eq("id", id);
    if (uErr) return Response.json({ error: uErr.message }, { status: 500 });

    // Invalidate ISR cache
    try {
      if (f.slug) revalidatePath(`/festivals/${f.slug}`);
      revalidatePath("/festivals");
    } catch {}

    return Response.json({ success: true, updatedFields: Object.keys(updates), generated: parsed });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
