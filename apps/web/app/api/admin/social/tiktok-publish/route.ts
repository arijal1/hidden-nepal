import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { tiktokPublishVideo, tiktokStatus } from "@/lib/social/tiktok";

export const runtime = "nodejs";
export const maxDuration = 60;

// POST { slug, videoUrl, caption, mode: "inbox"|"direct", series? } -> sends the Reel to TikTok
// POST { publishId } -> status
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try {
    if (typeof b.publishId === "string") return NextResponse.json(await tiktokStatus(b.publishId));
    if (typeof b.slug !== "string" || typeof b.videoUrl !== "string" || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/reels\//.test(b.videoUrl)) {
      return NextResponse.json({ error: "slug and an uploaded Reel are required" }, { status: 400 });
    }
    const mode = b.mode === "direct" ? "direct" : "inbox";
    const caption = String(b.caption ?? "").slice(0, 2200);
    const r = await tiktokPublishVideo({ videoUrl: b.videoUrl, caption, mode });
    const db = createAdminClient();
    const { data: dest } = await db.from("destinations").select("id,name").eq("slug", b.slug).maybeSingle();
    if (dest) await db.from("social_posts").insert({
      entity_type: "destination", entity_id: dest.id, entity_slug: b.slug, entity_name: dest.name, platform: "tiktok",
      title: `Reel: ${dest.name}`, caption, image_url: b.videoUrl, status: "published", published_at: new Date().toISOString(),
      platform_post_id: r.publishId, template: typeof b.series === "string" && b.series ? b.series.slice(0, 40) : "reel_studio",
      generated_by: "reel-studio", engagement_data: { posted_as: "reel", tiktok_mode: mode, tiktok_privacy: r.privacy },
    });
    return NextResponse.json({ ...r, mode });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message ?? e).slice(0, 500) }, { status: 502 });
  }
}
