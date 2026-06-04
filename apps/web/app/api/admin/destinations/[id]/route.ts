import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { notifyContentChange } from "@/lib/seo/notify-search-engines";
import { revalidatePath } from "next/cache";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
  }

  try {
    const data = await req.json();
    const supabase = createAdminClient();

    const { error } = await supabase
      .from("destinations")
      .update({
        name: data.name,
        name_nepali: data.nameNepali || null,
        tagline: data.tagline || null,
        description: data.description || null,
        province: data.province,
        category: data.category,
        is_hidden_gem: data.isHiddenGem,
        is_featured: data.isFeatured,
        is_published: data.isPublished,
        elevation_m: data.elevationM ? parseInt(data.elevationM) : null,
        best_season: data.bestSeason,
        cover_image_url: data.coverImageUrl || null,
        gallery_urls: Array.isArray(data.galleryUrls) ? data.galleryUrls : undefined,
        slug: data.slug || undefined,
        video_url: data.videoUrl || null,
        highlights: Array.isArray(data.highlights) ? data.highlights.filter((h: string) => h && h.trim()) : undefined,
        warnings: Array.isArray(data.warnings) ? data.warnings.filter((w: string) => w && w.trim()) : undefined,
        coordinates: (data.latitude && data.longitude && !isNaN(parseFloat(data.latitude)) && !isNaN(parseFloat(data.longitude)))
          ? `POINT(${parseFloat(data.longitude)} ${parseFloat(data.latitude)})`
          : undefined,
        tags: data.tags ? data.tags.split(",").map((t: string) => t.trim()).filter(Boolean) : [],
        seo_title: data.seoTitle || null,
        seo_description: data.seoDescription || null,
      })
      .eq("id", (await params).id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[admin/destinations PATCH]", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
  }

  const { id } = await params;
  const supabase = createAdminClient();
  const { error } = await supabase.from("destinations").delete().eq("id", id);
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
  return new Response(JSON.stringify({ success: true }), { status: 200 });
}
