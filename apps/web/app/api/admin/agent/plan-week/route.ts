import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { generatePost } from "@/lib/social/post-generator";
import { scoreEntity, selectTopWithVariety } from "@/lib/agent/scoring";
import { buildScheduleSlots } from "@/lib/agent/scheduler";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 min — generation takes time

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

export async function POST(req: NextRequest) {
  const { sessionClaims, userId } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { daysAhead = 7, dryRun = false } = await req.json();

    const supabase = createAdminClient();

    // 1. Fetch all eligible destinations (published, has photo, has content)
    const { data: destinations } = await supabase
      .from("destinations")
      .select("*, transport_routes(*)")
      .eq("is_published", true)
      .not("cover_image_url", "is", null)
      .not("description", "is", null);

    if (!destinations || destinations.length === 0) {
      return Response.json({ error: "No eligible destinations" }, { status: 400 });
    }

    // 2. Find entities posted in last 14 days (to skip)
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: recentPosts } = await supabase
      .from("social_posts")
      .select("entity_id")
      .eq("entity_type", "destination")
      .gte("created_at", fourteenDaysAgo);
    const recentlyPostedIds = new Set((recentPosts ?? []).map((p: any) => p.entity_id));

    // 3. Find upcoming festivals (next 14 days)
    const fourteenDaysFromNow = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: upcomingFestivals } = await supabase
      .from("festivals")
      .select("*")
      .gte("start_date", new Date().toISOString())
      .lte("start_date", fourteenDaysFromNow);

    // 4. Score all destinations
    const scored = destinations.map((d: any) => scoreEntity({
      entity: d,
      entityType: "destination",
      recentlyPostedIds,
      upcomingFestivals: upcomingFestivals ?? [],
    }));

    // 5. Pick top N with variety
    const topPicks = selectTopWithVariety(scored, daysAhead);
    if (topPicks.length === 0) {
      return Response.json({ error: "No eligible entities after scoring", scored: scored.slice(0, 5) }, { status: 400 });
    }

    // 6. Build schedule slots (2 per day: IG morning + FB evening)
    const slots = buildScheduleSlots({ daysAhead });

    // 7. Build the plan: each entity gets BOTH IG and FB slots on the same day
    // topPicks is sized to daysAhead, each pick uses 2 slots (one per platform)
    const plan: any[] = [];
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

    // 8. If dry run, return plan without creating posts
    if (dryRun) {
      return Response.json({
        success: true,
        dryRun: true,
        plan: plan.map(p => ({
          name: p.entity.name,
          province: p.entity.province,
          platform: p.platform,
          score: p.score,
          reasons: p.reasons,
          scheduledFor: p.scheduledFor,
        })),
        count: plan.length,
      });
    }

    // 9. Execute: generate post for each + auto-approve + schedule
    const results: any[] = [];
    for (const item of plan) {
      try {
        // Track recent template usage for variety
        const { data: recentTemplates } = await supabase
          .from("social_posts")
          .select("template")
          .eq("entity_id", item.entity.id)
          .not("template", "is", null)
          .order("created_at", { ascending: false })
          .limit(5);
        const recentlyUsedTemplateIds = (recentTemplates ?? []).map((t: any) => t.template).filter(Boolean);

        // Generate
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

        // Build branded OG image URL
        const imageUrl = buildOgImageUrl({
          template: post.template,
          visualHook: post.visualHook,
          visualSubtitle: post.visualSubtitle,
          destination: item.entity.name,
          province: item.entity.province,
          coverImageUrl: item.entity.cover_image_url,
          elevation_m: item.entity.elevation_m,
        });

        // Insert as approved+scheduled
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
            reviewed_by: userId,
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
          scheduledFor: item.scheduledFor,
          template: post.templateName,
          postId: inserted?.id,
        });
      } catch (e: any) {
        results.push({
          status: "failed",
          name: item.entity.name,
          platform: item.platform,
          error: e.message,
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
  } catch (e: any) {
    console.error("[/api/admin/agent/plan-week]", e);
    return Response.json({ error: e.message ?? "Planning failed" }, { status: 500 });
  }
}
