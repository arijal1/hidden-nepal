import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { z } from "zod";


export const maxDuration = 60;

const Schema = z.object({
  name: z.string().min(2),
  nameNepali: z.string().optional(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  slug: z.string().min(2),
  province: z.string(),
  category: z.string(),
  isHiddenGem: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(false),
  lat: z.string().optional(),
  lng: z.string().optional(),
  elevationM: z.string().optional(),
  bestSeason: z.array(z.string()).default([]),
  coverImageUrl: z.string().optional(),
  tags: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
  }

  try {
    const body = await req.json();
    const data = Schema.parse(body);
    const supabase = createAdminClient();

    const { data: inserted, error } = await supabase.from("destinations").insert({
      name: data.name,
      name_nepali: data.nameNepali || null,
      tagline: data.tagline || null,
      description: data.description || null,
      slug: data.slug,
      province: data.province,
      category: data.category,
      is_hidden_gem: data.isHiddenGem,
      is_featured: data.isFeatured,
      is_published: data.isPublished,
      coordinates: data.lat && data.lng
        ? `SRID=4326;POINT(${parseFloat(data.lng)} ${parseFloat(data.lat)})`
        : null,
      elevation_m: data.elevationM ? parseInt(data.elevationM) : null,
      best_season: data.bestSeason,
      cover_image_url: data.coverImageUrl || null,
      tags: data.tags ? data.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      seo_title: data.seoTitle || null,
      seo_description: data.seoDescription || null,
    }).select("id, slug, name").single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "A destination with this slug already exists" }, { status: 409 });
      }
      throw error;
    }

    // Fire-and-forget auto-enrichment (Wikipedia photos + AI content)
    if (inserted?.id) {
      const base = req.nextUrl.origin;
      const cookie = req.headers.get("cookie") ?? "";
      Promise.allSettled([
        fetch(`${base}/api/admin/destinations/${inserted.id}/enrich-photos`, { method: "POST", headers: { cookie } }),
        fetch(`${base}/api/admin/destinations/${inserted.id}/enrich-content`, { method: "POST", headers: { cookie } }),
      ]).catch(() => null);
    }

    return NextResponse.json({ success: true, id: inserted?.id, slug: inserted?.slug });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid data", details: err.errors }, { status: 400 });
    }
    console.error("[admin/destinations POST]", err);
    return NextResponse.json({ error: "Failed to create destination" }, { status: 500 });
  }
}
