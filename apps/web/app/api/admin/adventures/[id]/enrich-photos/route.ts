import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { findWikipediaPhotos } from "@/lib/discovery/photo-enrichment";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();

  const { data: adv, error } = await supabase
    .from("adventures")
    .select("id, slug, name, location_name, cover_image_url, gallery_urls")
    .eq("id", id)
    .single();
  if (error || !adv) return Response.json({ error: "Adventure not found" }, { status: 404 });

  try {
    // Try the location name first (better for activities like "paragliding in Sarangkot")
    const searchTerm = adv.location_name || adv.name;
    const photos = await findWikipediaPhotos(searchTerm);
    if (!photos || photos.length === 0) {
      return Response.json({ success: false, message: "No photos found on Wikipedia" });
    }

    const existing = new Set([adv.cover_image_url, ...(adv.gallery_urls ?? [])].filter(Boolean));
    const newPhotos = photos.filter((p) => !existing.has(p));

    const updates: any = {};
    if (!adv.cover_image_url && newPhotos.length > 0) {
      updates.cover_image_url = newPhotos[0];
      newPhotos.shift();
    }
    if (newPhotos.length > 0) {
      updates.gallery_urls = [...(adv.gallery_urls ?? []), ...newPhotos];
    }

    if (Object.keys(updates).length === 0) {
      return Response.json({ success: false, message: "All Wikipedia photos already in gallery" });
    }

    const { error: uErr } = await supabase.from("adventures").update(updates).eq("id", id);
    if (uErr) return Response.json({ error: uErr.message }, { status: 500 });

    try {
      if (adv.slug) revalidatePath(`/adventures/${adv.slug}`);
    } catch {}

    return Response.json({ success: true, added: newPhotos.length + (updates.cover_image_url ? 1 : 0) });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
