import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { enrichDestinationPhotos } from "@/lib/discovery/photo-enrichment";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();

  // Load destination
  const { data: dest, error: dErr } = await supabase
    .from("destinations")
    .select("id, slug, name, province, gallery_urls, cover_image_url")
    .eq("id", id)
    .single();
  if (dErr || !dest) return Response.json({ error: "Destination not found" }, { status: 404 });

  // Fetch new photos
  const newUrls = await enrichDestinationPhotos({
    destinationName: dest.name,
    province: dest.province,
    maxPhotos: 8,
  });

  if (newUrls.length === 0) {
    return Response.json({ success: false, message: "No additional photos found on Wikipedia" });
  }

  // Merge with existing gallery (de-duplicate)
  const existing = new Set([dest.cover_image_url, ...(dest.gallery_urls ?? [])].filter(Boolean));
  const fresh = newUrls.filter(u => !existing.has(u));
  const mergedGallery = [...(dest.gallery_urls ?? []), ...fresh].slice(0, 12); // cap at 12

  // Set cover if none
  const newCover = dest.cover_image_url ?? newUrls[0];

  const { error: uErr } = await supabase
    .from("destinations")
    .update({
      gallery_urls: mergedGallery,
      cover_image_url: newCover,
    })
    .eq("id", id);

  if (uErr) return Response.json({ error: uErr.message }, { status: 500 });

  return Response.json({
    success: true,
    photosAdded: fresh.length,
    galleryCount: mergedGallery.length,
    addedUrls: fresh,
  });
}
