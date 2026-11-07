import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { generateReelScript } from "@/lib/social/reel-script";

export const runtime = "nodejs";
export const maxDuration = 30;

// POST { slug, pillar?, voice? (default false = text-led, no voiceover) } -> reel script grounded in the destination's own data
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  let body: { slug?: string; pillar?: string; voice?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.slug || typeof body.slug !== "string") return NextResponse.json({ error: "slug required" }, { status: 400 });

  const db = createAdminClient();
  const { data, error } = await db
    .from("destinations")
    .select("slug,name,tagline,description,province,best_season")
    .eq("slug", body.slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Destination not found" }, { status: 404 });

  try {
    const script = await generateReelScript(
      { slug: data.slug, name: data.name, tagline: data.tagline, description: data.description, province: data.province, bestSeason: data.best_season },
      body.pillar as any,
      body.voice === true
    );
    return NextResponse.json({ slug: data.slug, script });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Generation failed" }, { status: 502 });
  }
}
