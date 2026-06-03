import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { createPin } from "@/lib/social/pinterest";
import { postToFacebookPage, postToInstagramFeed, postToInstagramStory, postToInstagramCarousel } from "@/lib/social/meta";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { postId, boardId, asStory } = await req.json();
    if (!postId) return Response.json({ error: "postId required" }, { status: 400 });

    const supabase = createAdminClient();
    const { data: post, error } = await supabase
      .from("social_posts")
      .select("*")
      .eq("id", postId)
      .single();
    if (error || !post) return Response.json({ error: "Post not found" }, { status: 404 });
    if (post.status !== "approved") return Response.json({ error: "Post must be approved first" }, { status: 400 });

    if (post.platform === "pinterest") {
      if (!boardId) return Response.json({ error: "boardId required for Pinterest" }, { status: 400 });
      if (!post.image_url) return Response.json({ error: "Pinterest requires an image_url" }, { status: 400 });

      const pin = await createPin({
        boardId,
        title: post.title ?? post.entity_name,
        description: post.caption ?? "",
        link: post.link_url,
        imageUrl: post.image_url,
        altText: post.entity_name,
      });

      await supabase.from("social_posts").update({
        status: "published",
        published_at: new Date().toISOString(),
        platform_post_id: pin.id,
        platform_post_url: pin.url,
      }).eq("id", postId);

      return Response.json({ success: true, platform: "pinterest", pinId: pin.id, pinUrl: pin.url });
    }

    if (post.platform === "facebook") {
      const result = await postToFacebookPage({
        message: `${post.title ? post.title + "\n\n" : ""}${post.caption ?? ""}`.trim(),
        link: post.link_url,
        imageUrl: post.image_url,
      });
      // For FB photo posts, result.post_id is the proper "pageid_postid" feed identifier — use it for engagement queries
      const fbPostId = result.post_id ?? result.id;
      await supabase.from("social_posts").update({
        status: "published",
        published_at: new Date().toISOString(),
        platform_post_id: fbPostId,
        platform_post_url: result.url,
      }).eq("id", postId);
      return Response.json({ success: true, platform: "facebook", postId: fbPostId, postUrl: result.url });
    }

    if (post.platform === "instagram") {
      // CAROUSEL path
      if (post.is_carousel && Array.isArray(post.carousel_slides) && post.carousel_slides.length >= 2) {
        const hashtagText = (post.hashtags ?? []).map((h: string) => h.startsWith("#") ? h : "#" + h).join(" ");
        const caption = `${post.caption ?? ""}\n\n${hashtagText}`.trim();
        const imageUrls = post.carousel_slides.map((s: any) => s.imageUrl).filter(Boolean);
        const result = await postToInstagramCarousel({ imageUrls, caption });
        await supabase.from("social_posts").update({
          status: "published",
          published_at: new Date().toISOString(),
          platform_post_id: result.id,
          platform_post_url: result.permalink ?? null,
        }).eq("id", postId);
        return Response.json({ success: true, platform: "instagram_carousel", postId: result.id, postUrl: result.permalink });
      }
      if (!post.image_url) return Response.json({ error: "Instagram requires an image_url" }, { status: 400 });

      if (asStory) {
        // Stories: image only, no caption (Instagram Stories API doesn't support captions)
        const result = await postToInstagramStory({ imageUrl: post.image_url });
        await supabase.from("social_posts").update({
          status: "published",
          published_at: new Date().toISOString(),
          platform_post_id: result.id,
          platform_post_url: null,
          engagement_data: { posted_as: "story" },
        }).eq("id", postId);
        return Response.json({ success: true, platform: "instagram_story", postId: result.id });
      }

      // Regular feed post
      const hashtagText = (post.hashtags ?? []).map((h: string) => h.startsWith("#") ? h : "#" + h).join(" ");
      const caption = `${post.caption ?? ""}\n\n${hashtagText}`.trim();
      const result = await postToInstagramFeed({ imageUrl: post.image_url, caption });
      await supabase.from("social_posts").update({
        status: "published",
        published_at: new Date().toISOString(),
        platform_post_id: result.id,
        platform_post_url: result.permalink ?? null,
      }).eq("id", postId);
      return Response.json({ success: true, platform: "instagram", postId: result.id, postUrl: result.permalink });
    }

    return Response.json({ error: `Auto-publish for ${post.platform} not yet implemented` }, { status: 400 });
  } catch (e: any) {
    console.error("[/api/admin/social/publish]", e);

    // Mark as failed
    try {
      const { postId } = await req.clone().json();
      const supabase = createAdminClient();
      await supabase.from("social_posts").update({
        status: "failed",
        rejection_reason: e.message,
      }).eq("id", postId);
    } catch {}

    return Response.json({ error: e.message ?? "Publish failed" }, { status: 500 });
  }
}
