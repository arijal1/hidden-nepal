import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { enrichDestinationContent } from "@/lib/discovery/content-enrichment";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();

  const { data: dest, error: dErr } = await supabase
    .from("destinations")
    .select("id, slug, name, province, category, elevation_m, description, tagline, seo_title, seo_description, highlights")
    .eq("id", id)
    .single();
  if (dErr || !dest) return Response.json({ error: "Destination not found" }, { status: 404 });

  try {
    const enriched = await enrichDestinationContent({
      name: dest.name,
      province: dest.province,
      category: dest.category,
      elevation_m: dest.elevation_m,
      existingDescription: dest.description,
    });

    // Only fill empty fields by default; admin can re-run to overwrite via ?force=true
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "true";

    const updates: any = {};
    if (force || !dest.tagline || dest.tagline.length < 10) updates.tagline = enriched.tagline;
    if (force || !dest.description || dest.description.length < 150) updates.description = enriched.description;
    if (force || !dest.seo_title) updates.seo_title = enriched.seoTitle;
    if (force || !dest.seo_description) updates.seo_description = enriched.seoDescription;
    if (force || !dest.highlights || dest.highlights.length === 0) updates.highlights = enriched.highlights;

    if (Object.keys(updates).length === 0) {
      return Response.json({ success: false, message: "All fields already populated. Add ?force=true to overwrite." });
    }

    const { error: uErr } = await supabase.from("destinations").update(updates).eq("id", id);
    if (uErr) return Response.json({ error: uErr.message }, { status: 500 });

    try {
      if (dest.slug) revalidatePath(`/destinations/${dest.slug}`);
      revalidatePath("/destinations");
    } catch {}
    return Response.json({ success: true, updatedFields: Object.keys(updates), generated: enriched });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
