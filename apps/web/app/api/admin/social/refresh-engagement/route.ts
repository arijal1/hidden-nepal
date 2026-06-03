import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { fetchFacebookEngagement, fetchInstagramEngagement } from "@/lib/social/meta-insights";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const supabase = createAdminClient();

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: posts } = await supabase
    .from("social_posts")
    .select("id, platform, platform_post_id, engagement_data")
    .eq("status", "published")
    .gte("published_at", thirtyDaysAgo)
    .not("platform_post_id", "is", null)
    .in("platform", ["facebook", "instagram"])
    .limit(50);

  if (!posts || posts.length === 0) return Response.json({ success: true, processed: 0 });

  let success = 0;
  let errors = 0;
  for (const post of posts) {
    try {
      const snapshot = post.platform === "facebook"
        ? await fetchFacebookEngagement(post.platform_post_id)
        : await fetchInstagramEngagement(post.platform_post_id);
      const existing = post.engagement_data ?? {};
      await supabase.from("social_posts").update({
        engagement_data: {
          ...existing,
          latest: snapshot,
          history: [...(Array.isArray(existing.history) ? existing.history.slice(-9) : []), snapshot],
        },
      }).eq("id", post.id);
      if (snapshot.error) errors++;
      else success++;
    } catch {
      errors++;
    }
  }

  return Response.json({ success: true, refreshed: success, errors, total: posts.length });
}
