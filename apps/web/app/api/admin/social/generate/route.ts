import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { generatePost, type GeneratorInput } from "@/lib/social/post-generator";

export const runtime = "nodejs";
export const maxDuration = 60;

type EntityType = "destination" | "trek" | "adventure" | "festival";
const TABLE_MAP: Record<EntityType, string> = {
  destination: "destinations",
  trek: "treks",
  adventure: "adventures",
  festival: "festivals",
};

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { entityType, entityId, platforms, templateId } = await req.json();
    if (!entityType || !entityId || !Array.isArray(platforms) || platforms.length === 0) {
      return Response.json({ error: "entityType, entityId, and platforms[] required" }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Load the entity
    const table = TABLE_MAP[entityType as EntityType];
    if (!table) return Response.json({ error: "Invalid entityType" }, { status: 400 });

    const selectFields = entityType === "destination" ? "*, transport_routes(*)" : "*";
    const { data: entity, error: eErr } = await supabase
      .from(table)
      .select(selectFields)
      .eq("id", entityId)
      .single();
    if (eErr || !entity) return Response.json({ error: "Entity not found" }, { status: 404 });

    // Find recently-used templates for this entity to encourage variety
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: recentPosts } = await supabase
      .from("social_posts")
      .select("template")
      .eq("entity_id", entityId)
      .eq("entity_type", entityType)
      .not("template", "is", null)
      .gte("created_at", fourteenDaysAgo)
      .order("created_at", { ascending: false })
      .limit(5);
    const recentlyUsedTemplateIds = (recentPosts ?? []).map((p: any) => p.template).filter(Boolean);

    // Generate for each platform in parallel
    const results = await Promise.allSettled(
      platforms.map(async (platform: string) => {
        const input: GeneratorInput = {
          entityType: entityType as any,
          entitySlug: entity.slug,
          entityName: entity.name,
          entityTagline: entity.tagline,
          entityDescription: entity.description,
          category: entity.category,
          province: entity.province,
          elevation_m: entity.elevation_m,
          coverImageUrl: entity.cover_image_url,
          platform: platform as any,
          entity, // full data for template requirement checks
          templateId, // optional: force specific template (from UI)
          recentlyUsedTemplateIds,
        };
        const post = await generatePost(input);
        return { platform, post };
      })
    );

    // Insert successful drafts
    const rows = [];
    const errors: any[] = [];
    for (const r of results) {
      if (r.status === "fulfilled") {
        const { platform, post } = r.value;
        rows.push({
          entity_type: entityType,
          entity_id: entityId,
          entity_slug: entity.slug,
          entity_name: entity.name,
          platform,
          title: post.title,
          caption: post.caption,
          hashtags: post.hashtags,
          image_url: entity.cover_image_url,
          image_aspect_ratio: post.imageAspectRatio,
          link_url: post.linkUrl,
          subreddit: post.subreddit ?? null,
          fb_group_suggestion: post.fbGroupSuggestion ?? null,
          generated_by: "claude-haiku-4-5",
          status: "draft",
          template: post.template,
        });
      } else {
        errors.push(r.reason?.message ?? String(r.reason));
      }
    }

    if (rows.length === 0) {
      return Response.json({ error: "All generations failed", errors }, { status: 500 });
    }

    const { data, error: iErr } = await supabase
      .from("social_posts")
      .insert(rows)
      .select("id, platform");

    if (iErr) return Response.json({ error: iErr.message }, { status: 500 });

    return Response.json({
      success: true,
      generated: data?.length ?? 0,
      requested: platforms.length,
      failures: errors,
    });
  } catch (e: any) {
    console.error("[/api/admin/social/generate] FULL ERROR:", e.message, e.stack);
    return Response.json({ error: e.message ?? "Generation failed", stack: e.stack?.slice(0, 500) }, { status: 500 });
  }
}
