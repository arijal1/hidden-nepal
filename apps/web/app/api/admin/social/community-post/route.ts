import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { generateCommunityPost } from "@/lib/social/community-post";
import { loadCommunityEntity } from "@/lib/social/community-source";
import {
  COMMUNITY_CHANNELS,
  COMMUNITY_SERIES,
  entityPublicUrl,
  type CommunityChannelId,
  type CommunityEntityType,
  type CommunitySeriesId,
} from "@/lib/social/community-series";

export const runtime = "nodejs";
export const maxDuration = 30;

const VALID_TYPES = new Set<CommunityEntityType>(["destination", "trek", "festival", "adventure"]);
const VALID_SERIES = new Set<CommunitySeriesId>(COMMUNITY_SERIES.map((s) => s.id));
const VALID_CHANNELS = new Set<CommunityChannelId>(COMMUNITY_CHANNELS.map((c) => c.id));

// POST { action: "generate", entityType, slug, series, channel, communityName? }
// POST { action: "log", entityType, slug, series, channel, communityName, title, body, postUrl?, photoUrl? }
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const entityType: CommunityEntityType = VALID_TYPES.has(b.entityType) ? b.entityType : "destination";
  const slug = typeof b.slug === "string" ? b.slug.trim() : "";
  if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });

  const series: CommunitySeriesId = VALID_SERIES.has(b.series) ? b.series : "beyond_ktm";
  const channel: CommunityChannelId = VALID_CHANNELS.has(b.channel) ? b.channel : "reddit";
  const channelDef = COMMUNITY_CHANNELS.find((c) => c.id === channel)!;
  const communityName = typeof b.communityName === "string" && b.communityName.trim()
    ? b.communityName.trim().slice(0, 80)
    : channelDef.defaultCommunity;

  const loaded = await loadCommunityEntity(entityType, slug);
  if (!loaded) return NextResponse.json({ error: `${entityType} not found` }, { status: 404 });

  const action = b.action ?? "generate";

  if (action === "generate") {
    try {
      const post = await generateCommunityPost(loaded.source, { series, channel, communityName });
      return NextResponse.json({
        post,
        pageUrl: entityPublicUrl(entityType, slug),
        entity: { id: loaded.id, slug, name: loaded.source.name, entityType },
      });
    } catch (e: any) {
      return NextResponse.json({ error: String(e?.message ?? "Generation failed").slice(0, 400) }, { status: 502 });
    }
  }

  if (action === "log") {
    const title = typeof b.title === "string" ? b.title.trim().slice(0, 200) : "";
    const bodyText = typeof b.body === "string" ? b.body.trim().slice(0, 8000) : "";
    if (!title || !bodyText) return NextResponse.json({ error: "title and body required" }, { status: 400 });

    const rawUrl = typeof b.postUrl === "string" ? b.postUrl.trim() : "";
    const postUrl = rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl.slice(0, 500) : null;
    const rawPhoto = typeof b.photoUrl === "string" ? b.photoUrl.trim() : "";
    const photoUrl = rawPhoto && /^https?:\/\//i.test(rawPhoto) ? rawPhoto.slice(0, 500) : null;

    const db = createAdminClient();
    const { data, error } = await db
      .from("social_posts")
      .insert({
        entity_type: entityType,
        entity_id: loaded.id,
        entity_slug: slug,
        entity_name: loaded.source.name,
        platform: channelDef.platformLogKey,
        title,
        caption: bodyText,
        image_url: photoUrl,
        link_url: entityPublicUrl(entityType, slug),
        status: "published",
        published_at: new Date().toISOString(),
        platform_post_url: postUrl,
        template: series,
        generated_by: "community-series",
        engagement_data: {
          posted_as: "community_series",
          channel,
          community_name: communityName,
        },
      })
      .select("id,entity_type,entity_slug,entity_name,platform,title,template,published_at,platform_post_url,engagement_data")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ logged: data });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const { error } = await createAdminClient()
    .from("social_posts")
    .delete()
    .eq("id", id)
    .eq("generated_by", "community-series");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: id });
}
