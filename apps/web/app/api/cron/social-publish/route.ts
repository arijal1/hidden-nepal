import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { postToFacebookPage, postToInstagramFeed, postToInstagramStory, postToInstagramCarousel, postToFacebookAlbum, igReelStart, igContainerStatus, igPublishContainer, igComment, postFacebookReel } from "@/lib/social/meta";
import { tiktokPublishVideo } from "@/lib/social/tiktok";
import { preflight } from "@/lib/social/sanitize";
import { carouselUrls } from "@/lib/social/carousel-urls";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  // Vercel Cron sends CRON_SECRET; the GitHub Actions scheduler sends SCHEDULER_SECRET.
  const authHeader = req.headers.get("authorization");
  const clean = (v?: string | null) => (v ?? "").trim().replace(/^["']|["']$/g, "").trim();
  const token = clean(authHeader?.replace(/^Bearer\s+/i, ""));
  const ok = !!token && [process.env.CRON_SECRET, process.env.SCHEDULER_SECRET].some((k) => !!clean(k) && clean(k) === token);
  if (!ok) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();

  // Find all approved posts that are scheduled for now or earlier
  const { data: dueposts, error } = await supabase
    .from("social_posts")
    .select("*")
    .eq("status", "approved")
    .not("scheduled_for", "is", null)
    .lte("scheduled_for", now)
    .limit(20);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!dueposts || dueposts.length === 0) {
    return Response.json({ success: true, published: 0, message: "No scheduled posts due" });
  }

  const results: any[] = [];

  for (const post of dueposts) {
    try {
      // Gate: never publish empty, cut-off, placeholder or symbol-garbage copy.
      const pf = preflight(post);
      if (!pf.ok) throw new Error("Blocked before posting: " + pf.problems.join("; "));
      post.caption = pf.caption;
      post.hashtags = pf.hashtags;
      if (post.is_carousel && post.carousel_slides?.slides) {
        const urls = carouselUrls(post.carousel_slides.slides, post.carousel_slides.credits ?? []);
        const r = post.platform === "instagram"
          ? await postToInstagramCarousel({ imageUrls: urls, caption: post.caption ?? "" })
          : await postToFacebookAlbum({ imageUrls: urls, message: post.caption ?? "" });
        const url = "permalink" in r ? r.permalink : (r as { url: string }).url;
        await supabase.from("social_posts").update({ status: "published", published_at: new Date().toISOString(), platform_post_id: r.id, platform_post_url: url ?? null }).eq("id", post.id);
        results.push({ id: post.id, platform: post.platform, status: "published", kind: "carousel", url });
        continue;
      }
      if (post.platform === "tiktok" && post.engagement_data?.kind === "reel") {
        const ed = post.engagement_data;
        const r = await tiktokPublishVideo({ videoUrl: ed.videoUrl, caption: post.caption ?? "", mode: ed.tiktokMode === "direct" ? "direct" : "inbox" });
        await supabase.from("social_posts").update({ status: "published", published_at: new Date().toISOString(), platform_post_id: r.publishId, engagement_data: { ...ed, posted_as: "reel", tiktok_privacy: r.privacy } }).eq("id", post.id);
        results.push({ id: post.id, platform: "tiktok", status: "published", kind: "reel" });
        continue;
      }
      if (post.engagement_data?.kind === "reel") {
        const ed = post.engagement_data;
        let id: string, url: string | undefined;
        if (post.platform === "facebook") {
          const r = await postFacebookReel({ videoUrl: ed.videoUrl, description: post.caption ?? "" });
          id = r.id; url = r.url;
        } else {
          // Instagram can take minutes to process a Reel: resume the same container on the next run instead of failing.
          const container: string = ed.igContainer ?? (await igReelStart({ videoUrl: ed.videoUrl, caption: post.caption ?? "", shareToFeed: ed.shareToFeed !== false }));
          const startedAt: number = ed.igStartedAt ?? Date.now();
          let status = "IN_PROGRESS";
          for (let i = 0; i < 10 && status !== "FINISHED"; i++) {
            await new Promise((r) => setTimeout(r, 4000));
            status = (await igContainerStatus(container)).status;
            if (status === "ERROR" || status === "EXPIRED") throw new Error("Instagram rejected the video (" + status + ")");
          }
          if (status !== "FINISHED") {
            if (Date.now() - startedAt > 30 * 60_000) throw new Error("Instagram still processing after 30 min");
            await supabase.from("social_posts").update({ engagement_data: { ...ed, igContainer: container, igStartedAt: startedAt } }).eq("id", post.id);
            results.push({ id: post.id, platform: "instagram", status: "processing" });
            continue;
          }
          const r = await igPublishContainer(container);
          id = r.id; url = r.permalink;
          if (ed.firstComment) { try { await igComment(r.id, ed.firstComment); } catch {} }
        }
        await supabase.from("social_posts").update({ status: "published", published_at: new Date().toISOString(), platform_post_id: id, platform_post_url: url ?? null, engagement_data: { ...ed, posted_as: "reel" } }).eq("id", post.id);
        results.push({ id: post.id, platform: post.platform, status: "published", kind: "reel", url });
        continue;
      }
      if (post.platform === "facebook") {
        const result = await postToFacebookPage({
          message: `${post.title ? post.title + "\n\n" : ""}${post.caption ?? ""}`.trim(),
          link: post.link_url,
          imageUrl: post.image_url,
        });
        const fbPostId = result.post_id ?? result.id;
        await supabase.from("social_posts").update({
          status: "published",
          published_at: new Date().toISOString(),
          platform_post_id: fbPostId,
          platform_post_url: result.url,
        }).eq("id", post.id);
        results.push({ id: post.id, platform: post.platform, status: "published", url: result.url });

      } else if (post.platform === "instagram") {
        if (!post.image_url) throw new Error("IG requires image_url");
        const isStory = post.engagement_data?.scheduled_as === "story";
        if (isStory) {
          const result = await postToInstagramStory({ imageUrl: post.image_url });
          await supabase.from("social_posts").update({
            status: "published",
            published_at: new Date().toISOString(),
            platform_post_id: result.id,
            engagement_data: { posted_as: "story" },
          }).eq("id", post.id);
          results.push({ id: post.id, platform: "instagram_story", status: "published" });
        } else {
          const hashtagText = (post.hashtags ?? []).map((h: string) => h.startsWith("#") ? h : "#" + h).join(" ");
          const caption = `${post.caption ?? ""}\n\n${hashtagText}`.trim();
          const result = await postToInstagramFeed({ imageUrl: post.image_url, caption });
          await supabase.from("social_posts").update({
            status: "published",
            published_at: new Date().toISOString(),
            platform_post_id: result.id,
            platform_post_url: result.permalink ?? null,
          }).eq("id", post.id);
          results.push({ id: post.id, platform: "instagram", status: "published", url: result.permalink });
        }
      } else {
        // Pinterest auto-publish isn't supported (API gated); leave for manual.
        results.push({ id: post.id, platform: post.platform, status: "skipped", reason: "platform requires manual" });
      }
    } catch (e: any) {
      console.error(`[social-publish] failed for ${post.id}:`, e.message);
      await supabase.from("social_posts").update({
        status: "failed",
        engagement_data: { ...(post.engagement_data ?? {}), error: e.message?.slice(0, 500) },
      }).eq("id", post.id);
      results.push({ id: post.id, platform: post.platform, status: "failed", error: e.message });
    }
  }

  return Response.json({
    success: true,
    processed: dueposts.length,
    results,
  });
}
