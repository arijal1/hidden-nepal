import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { postToFacebookAlbum, postToInstagramCarousel } from "@/lib/social/meta";

export const runtime = "nodejs";
export const maxDuration = 60;

const SITE = "https://hideoutnepal.com";

type SlideIn = { headline: string; body?: string; image?: string };

// POST { slug, slides: [{headline, body, image?}], credits: string[], caption, platforms: ("instagram"|"facebook")[] }
// Slide images are rendered by our own /api/og/carousel route; only Wikimedia photo URLs are accepted.
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  if (!b || typeof b.slug !== "string" || !Array.isArray(b.slides) || typeof b.caption !== "string") {
    return NextResponse.json({ error: "slug, slides, caption required" }, { status: 400 });
  }
  const platforms: string[] = (Array.isArray(b.platforms) ? b.platforms : []).filter((p: string) => p === "instagram" || p === "facebook");
  if (!platforms.length) return NextResponse.json({ error: "Pick at least one platform" }, { status: 400 });
  const slides: SlideIn[] = b.slides.slice(0, 9);
  if (slides.length < 2) return NextResponse.json({ error: "At least 2 slides" }, { status: 400 });
  const credits: string[] = (Array.isArray(b.credits) ? b.credits : []).filter((c: unknown) => typeof c === "string").slice(0, 8);

  for (const s of slides) {
    if (typeof s.headline !== "string") return NextResponse.json({ error: "Bad slide" }, { status: 400 });
    if (s.image) {
      let h = ""; try { h = new URL(s.image).hostname; } catch {}
      if (!/(^|\.)wikimedia\.org$/.test(h)) return NextResponse.json({ error: `Only Wikimedia photos allowed (got host "${h || "invalid URL"}")` }, { status: 400 });
    }
  }

  const total = slides.length + (credits.length ? 1 : 0);
  const urls = slides.map((s, i) =>
    `${SITE}/api/og/carousel?kind=slide&n=${i + 1}&total=${total}&h=${encodeURIComponent(s.headline)}&b=${encodeURIComponent(s.body ?? "")}${s.image ? `&image=${encodeURIComponent(s.image)}` : ""}`
  );
  if (credits.length) urls.push(`${SITE}/api/og/carousel?kind=credits&credits=${encodeURIComponent(credits.join("|"))}`);

  const db = createAdminClient();
  const { data: dest } = await db.from("destinations").select("id,name").eq("slug", b.slug).maybeSingle();
  if (!dest) return NextResponse.json({ error: "Destination not found" }, { status: 404 });

  const link = `${SITE}/destinations/${b.slug}`;
  const results: Record<string, { ok: boolean; url?: string; error?: string }> = {};
  await Promise.all(platforms.map(async (platform) => {
    try {
      const r = platform === "instagram"
        ? await postToInstagramCarousel({ imageUrls: urls, caption: b.caption })
        : await postToFacebookAlbum({ imageUrls: urls, message: b.caption });
      const url = "permalink" in r ? r.permalink : (r as { url: string }).url;
      results[platform] = { ok: true, url };
      await db.from("social_posts").insert({
        entity_type: "destination", entity_id: dest.id, entity_slug: b.slug, entity_name: dest.name,
        platform, title: slides[0].headline, caption: b.caption, image_url: urls[0], link_url: link,
        status: "published", published_at: new Date().toISOString(), platform_post_id: r.id, platform_post_url: url ?? null,
        is_carousel: true, carousel_slides: slides, template: "carousel_studio", generated_by: "carousel-studio",
      });
    } catch (e: any) {
      results[platform] = { ok: false, error: String(e.message ?? e).slice(0, 400) };
    }
  }));
  return NextResponse.json({ results });
}
