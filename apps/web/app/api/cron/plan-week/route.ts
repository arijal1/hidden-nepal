import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { generatePost } from "@/lib/social/post-generator";
import { scoreEntity, selectTopWithVariety } from "@/lib/agent/scoring";
import { buildScheduleSlots } from "@/lib/agent/scheduler";

export const runtime = "nodejs";
export const maxDuration = 300;

const SITE_URL = "https://hideoutnepal.com";

const TEMPLATE_TO_VISUAL: Record<string, "quote" | "stat" | "fact" | "alert"> = {
  hidden_gem: "alert",
  did_you_know: "fact",
  best_time: "quote",
  photo_story: "quote",
  cost_reality: "stat",
  top_highlights: "quote",
  local_insider: "quote",
  altitude_challenge: "stat",
};

function buildOgImageUrl(opts: {
  template: string;
  visualHook: string;
  visualSubtitle: string;
  destination: string;
  province?: string;
  coverImageUrl?: string;
  elevation_m?: number;
}): string {
  const visualType = TEMPLATE_TO_VISUAL[opts.template] ?? "quote";
  let text = opts.visualHook;
  let subtitle = opts.visualSubtitle;
  if (opts.template === "altitude_challenge" && opts.elevation_m) {
    text = `${opts.elevation_m}m`;
    subtitle = opts.visualHook;
  }
  const params = new URLSearchParams({
    type: visualType,
    text,
    subtitle,
    destination: opts.destination,
    province: opts.province ?? "",
  });
  if (opts.coverImageUrl) params.set("image", opts.coverImageUrl);
  return `${SITE_URL}/api/og/social-v2?${params.toString()}`;
}

export async function GET(req: NextRequest) {
  // Cron auth
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const daysAhead = Number(new URL(req.url).searchParams.get("days") ?? 7);

  try {
    const supabase = createAdminClient();

    // 1. Fetch eligible destinations
    const { data: destinations } = await supabase
      .from("destinations")
      .select("*, transport_routes(*)")
      .eq("is_published", true)
      .not("cover_image_url", "is", null)
      .not("description", "is", null);
    if (!destinations || destinations.length === 0) {
      return Response.json({ error: "No eligible destinations" }, { status: 400 });
    }

    // 2. Skip entities posted in last 14 days
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: recentPosts } = await supabase
      .from("social_posts")
      .select("entity_id")
      .eq("entity_type", "destination")
      .gte("created_at", fourteenDaysAgo);
    const recentlyPostedIds = new Set((recentPosts ?? []).map((p: { entity_id: string }) => p.entity_id));

    // 3. Upcoming festivals
    const fourteenDaysFromNow = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: upcomingFestivals } = await supabase
      .from("festivals")
      .select("*")
      .gte("start_date", new Date().toISOString())
      .lte("start_date", fourteenDaysFromNow);

    // 4. Score
    const scored = destinations.map((d) => scoreEntity({
      entity: d,
      entityType: "destination",
      recentlyPostedIds,
      upcomingFestivals: upcomingFestivals ?? [],
    }));

    // 5. Select top with variety
    const topPicks = selectTopWithVariety(scored, daysAhead);
    if (topPicks.length === 0) {
      return Response.json({ error: "No eligible entities after scoring" }, { status: 400 });
    }

    // 6. Slots
    const slots = buildScheduleSlots({ daysAhead });

    // 7. Plan
    const plan: Array<{
      entity: typeof destinations[0];
      entityType: string;
      score: number;
      reasons: string[];
      platform: string;
      scheduledFor: string;
    }> = [];
    for (let day = 0; day < daysAhead && day < topPicks.length; day++) {
      const pick = topPicks[day];
      const daySlots = slots.filter(s => s.dayIndex === day);
      for (const slot of daySlots) {
        plan.push({
          entity: pick.entity,
          entityType: pick.entityType,
          score: Math.round(pick.score),
          reasons: pick.reasons,
          platform: slot.platform,
          scheduledFor: slot.date.toISOString(),
        });
      }
    }

    // 8. Generate + insert
    const results: Array<{ status: string; name: string; platform: string; error?: string; postId?: string }> = [];
    for (const item of plan) {
      try {
        const { data: recentTemplates } = await supabase
          .from("social_posts")
          .select("template")
          .eq("entity_id", item.entity.id)
          .not("template", "is", null)
          .order("created_at", { ascending: false })
          .limit(5);
        const recentlyUsedTemplateIds = (recentTemplates ?? [])
          .map((t: { template: string }) => t.template)
          .filter(Boolean);

        const post = await generatePost({
          entityType: "destination",
          entitySlug: item.entity.slug,
          entityName: item.entity.name,
          entityTagline: item.entity.tagline,
          entityDescription: item.entity.description,
          category: item.entity.category,
          province: item.entity.province,
          elevation_m: item.entity.elevation_m,
          coverImageUrl: item.entity.cover_image_url,
          platform: item.platform,
          entity: item.entity,
          recentlyUsedTemplateIds,
        });

        const imageUrl = buildOgImageUrl({
          template: post.template,
          visualHook: post.visualHook,
          visualSubtitle: post.visualSubtitle,
          destination: item.entity.name,
          province: item.entity.province,
          coverImageUrl: item.entity.cover_image_url,
          elevation_m: item.entity.elevation_m,
        });

        const { data: inserted, error: insErr } = await supabase
          .from("social_posts")
          .insert({
            entity_type: "destination",
            entity_id: item.entity.id,
            entity_slug: item.entity.slug,
            entity_name: item.entity.name,
            platform: item.platform,
            title: post.title,
            caption: post.caption,
            hashtags: post.hashtags,
            image_url: imageUrl,
            image_aspect_ratio: post.imageAspectRatio,
            link_url: post.linkUrl,
            generated_by: "agent-haiku-4-5",
            status: "approved",
            scheduled_for: item.scheduledFor,
            template: post.template,
            reviewed_by: "cron-plan-week",
            reviewed_at: new Date().toISOString(),
            planned_by_agent: true,
            agent_score: item.score,
          })
          .select("id")
          .single();
        if (insErr) throw new Error(insErr.message);

        results.push({
          status: "scheduled",
          name: item.entity.name,
          platform: item.platform,
          postId: inserted?.id,
        });
      } catch (e) {
        const err = e as Error;
        results.push({
          status: "failed",
          name: item.entity.name,
          platform: item.platform,
          error: err.message,
        });
      }
    }

    const successful = results.filter(r => r.status === "scheduled").length;
    return Response.json({
      success: true,
      planned: successful,
      total: plan.length,
      results,
    });
  } catch (e) {
    const err = e as Error;
    console.error("[/api/cron/plan-week]", err);
    return Response.json({ error: err.message ?? "Planning failed" }, { status: 500 });
  }
}
