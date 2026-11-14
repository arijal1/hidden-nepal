import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { isWikimediaHost } from "@/lib/social/carousel-urls";

export const runtime = "nodejs";

const SITE = "https://hideoutnepal.com";

// POST { type: "carousel"|"reel", slug, caption, platforms, when (ISO),
//        carousel: { slides:[{headline,body,image}], credits:[] }  |  reel: { videoUrl, firstComment?, shareToFeed?, series? } }
// Queues one social_posts row per platform (status approved). The social-publish job posts them when due.
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  if (!b || typeof b.slug !== "string" || typeof b.caption !== "string" || !Array.isArray(b.platforms)) return NextResponse.json({ error: "slug, caption, platforms required" }, { status: 400 });
  const when = new Date(b.when);
  if (isNaN(+when) || +when < Date.now() + 60_000) return NextResponse.json({ error: "Pick a time in the future" }, { status: 400 });
  const platforms = b.platforms.filter((p: string) => p === "instagram" || p === "facebook" || (p === "tiktok" && b.type === "reel"));
  if (!platforms.length) return NextResponse.json({ error: "Pick a platform" }, { status: 400 });

  let extra: Record<string, unknown>;
  if (b.type === "carousel") {
    const slides = Array.isArray(b.carousel?.slides) ? b.carousel.slides.slice(0, 9) : [];
    if (slides.length < 2 || slides.some((s: any) => typeof s.headline !== "string" || (s.image && !isWikimediaHost(s.image)))) return NextResponse.json({ error: "Bad slides" }, { status: 400 });
    extra = { is_carousel: true, carousel_slides: { slides, credits: (b.carousel.credits ?? []).filter((c: unknown) => typeof c === "string").slice(0, 8) }, template: "carousel", engagement_data: { kind: "carousel" } };
  } else if (b.type === "reel") {
    const v = b.reel?.videoUrl;
    if (typeof v !== "string" || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/reels\//.test(v)) return NextResponse.json({ error: "Upload the Reel first" }, { status: 400 });
    extra = { image_url: v, template: typeof b.reel.series === "string" && b.reel.series ? b.reel.series.slice(0, 40) : "reel_studio", engagement_data: { kind: "reel", videoUrl: v, firstComment: String(b.reel.firstComment ?? "").slice(0, 2000), shareToFeed: b.reel.shareToFeed !== false, tiktokMode: b.reel.tiktokMode === "direct" ? "direct" : "inbox" } };
  } else return NextResponse.json({ error: "type must be carousel or reel" }, { status: 400 });

  const db = createAdminClient();
  const { data: dest } = await db.from("destinations").select("id,name").eq("slug", b.slug).maybeSingle();
  if (!dest) return NextResponse.json({ error: "Destination not found" }, { status: 404 });
  const rows = platforms.map((platform: string) => ({
    entity_type: "destination", entity_id: dest.id, entity_slug: b.slug, entity_name: dest.name, platform,
    title: `${b.type === "reel" ? "Reel" : "Carousel"}: ${dest.name}`, caption: b.caption.slice(0, 2200), link_url: `${SITE}/destinations/${b.slug}`,
    status: "approved", scheduled_for: when.toISOString(), generated_by: "studio-schedule", ...extra,
  }));
  const { error } = await db.from("social_posts").insert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, scheduled_for: when.toISOString(), count: rows.length });
}

// DELETE ?id=... cancels a queued (approved, not yet published) post
export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const { error } = await createAdminClient().from("social_posts").delete().eq("id", id).eq("status", "approved");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
