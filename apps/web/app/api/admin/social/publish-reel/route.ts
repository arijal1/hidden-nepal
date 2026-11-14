import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { igReelStart, igContainerStatus, igPublishContainer, igComment, postFacebookReel } from "@/lib/social/meta";

export const runtime = "nodejs";
export const maxDuration = 60;

const SITE = "https://hideoutnepal.com";

// POST {action:"start", slug, videoUrl, caption, platforms, shareToFeed?}
//   -> creates the IG container and (if selected) publishes the Facebook Reel. Returns {igContainerId?, fb?}
// POST {action:"ig-status", slug, igContainerId, caption, firstComment?}
//   -> {status}; when FINISHED it publishes, posts the first comment, logs it, and returns {published:true, url}
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  if (!b || typeof b.slug !== "string") return NextResponse.json({ error: "slug required" }, { status: 400 });

  const db = createAdminClient();
  const { data: dest } = await db.from("destinations").select("id,name").eq("slug", b.slug).maybeSingle();
  if (!dest) return NextResponse.json({ error: "Destination not found" }, { status: 404 });
  const log = (platform: string, id: string, url: string | undefined, caption: string, videoUrl: string) =>
    db.from("social_posts").insert({
      entity_type: "destination", entity_id: dest.id, entity_slug: b.slug, entity_name: dest.name,
      platform, title: `Reel: ${dest.name}`, caption, image_url: videoUrl, link_url: `${SITE}/destinations/${b.slug}`,
      status: "published", published_at: new Date().toISOString(), platform_post_id: id, platform_post_url: url ?? null,
      template: typeof b.series === "string" && b.series ? b.series.slice(0, 40) : "reel_studio", generated_by: "reel-studio", engagement_data: { posted_as: "reel" },
    });

  try {
    if (b.action === "start") {
      const videoUrl: string = b.videoUrl;
      if (typeof videoUrl !== "string" || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/reels\//.test(videoUrl)) {
        return NextResponse.json({ error: "videoUrl must be an uploaded Reel" }, { status: 400 });
      }
      const caption = String(b.caption ?? "").slice(0, 2200);
      const platforms: string[] = Array.isArray(b.platforms) ? b.platforms : [];
      const out: { igContainerId?: string; fb?: { ok: boolean; url?: string; error?: string } } = {};
      if (platforms.includes("instagram")) out.igContainerId = await igReelStart({ videoUrl, caption, shareToFeed: b.shareToFeed !== false });
      if (platforms.includes("facebook")) {
        try {
          const r = await postFacebookReel({ videoUrl, description: caption });
          out.fb = { ok: true, url: r.url };
          await log("facebook", r.id, r.url, caption, videoUrl);
        } catch (e: any) { out.fb = { ok: false, error: String(e.message).slice(0, 400) }; }
      }
      return NextResponse.json(out);
    }

    if (b.action === "ig-status") {
      const s = await igContainerStatus(String(b.igContainerId));
      if (s.status === "ERROR" || s.status === "EXPIRED") return NextResponse.json({ status: s.status, error: s.detail ?? "Instagram rejected the video" });
      if (s.status !== "FINISHED") return NextResponse.json({ status: s.status });
      const r = await igPublishContainer(String(b.igContainerId));
      let commentErr: string | undefined;
      if (typeof b.firstComment === "string" && b.firstComment.trim()) {
        try { await igComment(r.id, b.firstComment.trim().slice(0, 2000)); } catch (e: any) { commentErr = String(e.message).slice(0, 300); }
      }
      await log("instagram", r.id, r.permalink, String(b.caption ?? ""), String(b.videoUrl ?? ""));
      return NextResponse.json({ status: "FINISHED", published: true, url: r.permalink, commentErr });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message ?? e).slice(0, 500) }, { status: 502 });
  }
}
