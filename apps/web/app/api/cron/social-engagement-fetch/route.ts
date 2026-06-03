import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { fetchFacebookEngagement, fetchInstagramEngagement } from "@/lib/social/meta-insights";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Fetch engagement for posts published in last 30 days
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: posts, error } = await supabase
    .from("social_posts")
    .select("id, platform, platform_post_id, engagement_data")
    .eq("status", "published")
    .gte("published_at", thirtyDaysAgo)
    .not("platform_post_id", "is", null)
    .in("platform", ["facebook", "instagram"])
    .limit(100);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!posts || posts.length === 0) {
    return Response.json({ success: true, processed: 0, message: "No posts to refresh" });
  }

  const results: any[] = [];

  for (const post of posts) {
    try {
      const snapshot = post.platform === "facebook"
        ? await fetchFacebookEngagement(post.platform_post_id)
        : await fetchInstagramEngagement(post.platform_post_id);

      // Preserve any existing engagement data, merge with new snapshot
      const existing = post.engagement_data ?? {};
      const merged = {
        ...existing,
        latest: snapshot,
        // Keep a history of snapshots for tracking growth over time
        history: [
          ...(Array.isArray(existing.history) ? existing.history.slice(-9) : []),
          snapshot,
        ],
      };

      await supabase
        .from("social_posts")
        .update({ engagement_data: merged })
        .eq("id", post.id);

      results.push({
        id: post.id,
        platform: post.platform,
        likes: snapshot.likes,
        comments: snapshot.comments,
        error: snapshot.error,
      });
    } catch (e: any) {
      results.push({ id: post.id, error: e.message });
    }
  }

  return Response.json({
    success: true,
    processed: posts.length,
    results: results.slice(0, 20),
  });
}
