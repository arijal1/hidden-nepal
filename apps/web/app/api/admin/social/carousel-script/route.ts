import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { generateCarouselScript } from "@/lib/social/carousel-script";

export const runtime = "nodejs";
export const maxDuration = 30;

// POST { slug } -> 6-slide carousel script grounded in the destination's own data
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  if (!body.slug || typeof body.slug !== "string") return NextResponse.json({ error: "slug required" }, { status: 400 });
  const { data, error } = await createAdminClient()
    .from("destinations")
    .select("slug,name,tagline,description,province,best_season")
    .eq("slug", body.slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Destination not found" }, { status: 404 });
  try {
    const script = await generateCarouselScript({
      slug: data.slug, name: data.name, tagline: data.tagline, description: data.description,
      province: data.province, bestSeason: data.best_season,
    });
    return NextResponse.json({ slug: data.slug, script });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Generation failed" }, { status: 502 });
  }
}
