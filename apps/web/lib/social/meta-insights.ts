// lib/social/meta-insights.ts — Fetch engagement metrics from FB Page + IG

const API_BASE = "https://graph.facebook.com/v25.0";

function token(): string {
  const t = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  if (!t) throw new Error("FACEBOOK_PAGE_ACCESS_TOKEN not configured");
  return t;
}

export type EngagementSnapshot = {
  fetched_at: string;
  likes?: number;
  comments?: number;
  shares?: number;
  reach?: number;
  impressions?: number;
  saved?: number;
  engagement?: number;
  error?: string;
};

// Fetch FB Page post insights
export async function fetchFacebookEngagement(postId: string): Promise<EngagementSnapshot> {
  const fetched_at = new Date().toISOString();
  try {
    // Basic reactions/comments/shares via post object
    const fields = "likes.summary(true).limit(0),comments.summary(true).limit(0),reactions.summary(true).limit(0)";
    const r = await fetch(`${API_BASE}/${postId}?fields=${fields}&access_token=${token()}`);
    if (!r.ok) {
      const errText = await r.text();
      return { fetched_at, error: `FB post fetch failed: ${errText.slice(0, 200)}` };
    }
    const data = await r.json();

    return {
      fetched_at,
      likes: data.reactions?.summary?.total_count ?? data.likes?.summary?.total_count ?? 0,
      comments: data.comments?.summary?.total_count ?? 0,
      shares: typeof data.shares?.count === "number" ? data.shares.count : undefined,
    };
  } catch (e: any) {
    return { fetched_at, error: e.message?.slice(0, 200) };
  }
}

// Fetch IG media insights
export async function fetchInstagramEngagement(mediaId: string): Promise<EngagementSnapshot> {
  const fetched_at = new Date().toISOString();
  try {
    // First get basic counts (always available)
    const basicFields = "like_count,comments_count";
    const r1 = await fetch(`${API_BASE}/${mediaId}?fields=${basicFields}&access_token=${token()}`);
    if (!r1.ok) {
      const errText = await r1.text();
      return { fetched_at, error: `IG basic fetch failed: ${errText.slice(0, 200)}` };
    }
    const basic = await r1.json();

    // Try insights (reach, impressions, saved) — may fail for older posts
    let reach: number | undefined;
    let impressions: number | undefined;
    let saved: number | undefined;
    try {
      const insightsFields = "reach,impressions,saved";
      const r2 = await fetch(`${API_BASE}/${mediaId}/insights?metric=${insightsFields}&access_token=${token()}`);
      if (r2.ok) {
        const insights = await r2.json();
        for (const item of insights.data ?? []) {
          const val = item.values?.[0]?.value;
          if (item.name === "reach") reach = val;
          if (item.name === "impressions") impressions = val;
          if (item.name === "saved") saved = val;
        }
      }
    } catch {}

    return {
      fetched_at,
      likes: basic.like_count ?? 0,
      comments: basic.comments_count ?? 0,
      reach,
      impressions,
      saved,
    };
  } catch (e: any) {
    return { fetched_at, error: e.message?.slice(0, 200) };
  }
}
