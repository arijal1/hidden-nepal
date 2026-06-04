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

  const { data: trek, error } = await supabase
    .from("treks")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !trek) return Response.json({ error: "Trek not found" }, { status: 404 });

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "true";

  try {
    const context = [
      `Name: ${trek.name}`,
      trek.difficulty && `Difficulty: ${trek.difficulty}`,
      trek.duration_days && `Duration: ${trek.duration_days} days`,
      trek.distance_km && `Distance: ${trek.distance_km}km`,
      trek.max_elevation_m && `Max elevation: ${trek.max_elevation_m}m`,
      trek.start_point && `Starts at: ${trek.start_point}`,
      trek.end_point && `Ends at: ${trek.end_point}`,
      trek.permit_required && `Permits required: ${trek.permit_info ?? "yes"}`,
      trek.description && `Existing notes: ${trek.description.slice(0, 400)}`,
    ].filter(Boolean).join("\n");

    const prompt = `You are writing editorial content for Hideout Nepal, a thoughtful travel discovery platform for Nepal. Brand voice: factually accurate, treats readers as intelligent travelers, no hype.

Generate content for this TREK in Nepal:
${context}

Use ONLY information that is plausibly true based on inputs and common knowledge of Nepal trekking. Don't invent specific facts you're not certain about.

Output ONLY valid JSON (no markdown, no commentary):
{
  "description": "220-320 word editorial description. Cover what the trek is, the experience (terrain, altitude, culture along the way), why it's worth doing, who it's for. Factual tone.",
  "highlights": ["5-7 short phrases of what makes this trek notable, each under 60 chars"],
  "packingList": ["8-12 essential items specifically for this trek's difficulty/altitude/season, each under 50 chars"]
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

    const updates: any = {};
    if (force || !trek.description || trek.description.length < 150) updates.description = parsed.description;
    if (force || !trek.highlights || trek.highlights.length === 0) updates.highlights = parsed.highlights ?? [];
    if (force || !trek.packing_list || trek.packing_list.length === 0) updates.packing_list = parsed.packingList ?? [];

    if (Object.keys(updates).length === 0) {
      return Response.json({ success: false, message: "All fields already populated. Use ?force=true to overwrite." });
    }

    const { error: uErr } = await supabase.from("treks").update(updates).eq("id", id);
    if (uErr) return Response.json({ error: uErr.message }, { status: 500 });

    try {
      if (trek.slug) revalidatePath(`/treks/${trek.slug}`);
      revalidatePath("/treks");
    } catch {}

    return Response.json({ success: true, updatedFields: Object.keys(updates), generated: parsed });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
