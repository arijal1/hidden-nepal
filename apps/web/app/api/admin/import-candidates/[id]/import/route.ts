import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/server";
import { getWikipediaFullText, getWikivoyageArticle, getWikimediaImages } from "@/lib/content/wikipedia";

export const runtime = "nodejs";
export const maxDuration = 60;

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const publish = body.publish ?? false;

  const supabase = createAdminClient();

  // Fetch the candidate
  const { data: c, error: fetchErr } = await supabase.from("import_candidates").select("*").eq("id", id).single();
  if (fetchErr || !c) return Response.json({ error: "Candidate not found" }, { status: 404 });

  // Check if already imported
  const { data: existing } = await supabase.from("destinations").select("id").eq("slug", c.slug).maybeSingle();
  if (existing) {
    await supabase.from("import_candidates").update({ status: "imported", imported_destination_id: existing.id }).eq("id", id);
    return Response.json({ error: "Already in destinations", existing: true }, { status: 409 });
  }

  // Fetch richer context for AI
  const wikiTitle = c.wikipedia_title ?? c.name;
  const [wikiFull, wikivoyage, gallery] = await Promise.all([
    getWikipediaFullText(wikiTitle).catch(() => ""),
    getWikivoyageArticle(c.name).catch(() => ""),
    getWikimediaImages(c.name, 6).catch(() => []),
  ]);

  const prompt = `You are writing for Hideout Nepal. Return ONLY JSON:
{
  "tagline": "10-15 word evocative line",
  "description": "300-450 words, concrete opening, specific details",
  "highlights": ["5-7 specific things to do/see"],
  "bestSeason": ["seasons"],
  "tags": ["6-10 lowercase tags"],
  "warnings": ["practical warnings or empty array"],
  "seoTitle": "60-char title",
  "seoDescription": "150-char meta",
  "isHiddenGem": false
}

AVOID: "hidden gem", "must-visit", "breathtaking", "nestled". Be specific.

Location: ${c.name}${c.name_nepali ? ` (${c.name_nepali})` : ""}
Province: ${c.province}
Category: ${c.category}
${c.elevation_m ? `Elevation: ${c.elevation_m}m` : ""}
${wikiFull ? `\n\nWikipedia:\n${wikiFull}` : ""}
${wikivoyage ? `\n\nWikivoyage:\n${wikivoyage}` : ""}`;

  let aiData: any = {};
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2500,
      temperature: 0.6,
      messages: [{ role: "user", content: prompt }],
    });
    let raw = (response.content[0] as any)?.text ?? "{}";
    raw = raw.trim().replace(/^```json\s*/gm, "").replace(/```\s*$/gm, "");
    const fb = raw.indexOf("{");
    const lb = raw.lastIndexOf("}");
    if (fb !== -1) raw = raw.slice(fb, lb + 1);
    aiData = JSON.parse(raw);
  } catch (err: any) {
    return Response.json({ error: `AI enrichment failed: ${err.message}` }, { status: 500 });
  }

  const coverImage = c.image_url ?? gallery[0] ?? null;
  const galleryUrls = (c.gallery_urls && c.gallery_urls.length > 0 ? c.gallery_urls : gallery).filter((u: string) => u !== coverImage).slice(0, 5);

  const { data: inserted, error: insertErr } = await supabase.from("destinations").insert({
    name: c.name,
    name_nepali: c.name_nepali,
    slug: c.slug,
    tagline: aiData.tagline,
    description: aiData.description,
    province: c.province,
    category: c.category,
    is_hidden_gem: aiData.isHiddenGem ?? false,
    is_published: publish,
    coordinates: `SRID=4326;POINT(${c.lng} ${c.lat})`,
    elevation_m: c.elevation_m,
    best_season: aiData.bestSeason ?? [],
    highlights: aiData.highlights ?? [],
    warnings: aiData.warnings ?? [],
    tags: aiData.tags ?? [],
    cover_image_url: coverImage,
    gallery_urls: galleryUrls,
    seo_title: aiData.seoTitle,
    seo_description: aiData.seoDescription,
    source: "discovery_history",
  }).select("id").single();

  if (insertErr) return Response.json({ error: insertErr.message }, { status: 500 });

  // Mark candidate as imported
  await supabase.from("import_candidates").update({
    status: "imported",
    imported_destination_id: inserted.id,
    status_changed_at: new Date().toISOString(),
  }).eq("id", id);

  return Response.json({ success: true, destinationId: inserted.id, slug: c.slug });
}
