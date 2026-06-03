import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { postToFacebookPage, postToInstagramFeed, postToInstagramStory } from "@/lib/social/meta";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  // Vercel Cron auth
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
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
        engagement_data: { error: e.message?.slice(0, 500) },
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
