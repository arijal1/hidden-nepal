import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { sessionClaims, userId } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { candidateId, edits } = await req.json();
    if (!candidateId) return Response.json({ error: "candidateId required" }, { status: 400 });

    const supabase = createAdminClient();

    // Load candidate
    const { data: c, error: cErr } = await supabase
      .from("discovery_candidates")
      .select("*")
      .eq("id", candidateId)
      .single();
    if (cErr || !c) return Response.json({ error: "Candidate not found" }, { status: 404 });

    // Merge edits (admin may have refined name/description/etc before approving)
    const merged = { ...c, ...(edits ?? {}) };

    // Promote based on entity_type
    let promotedTable: string;
    let promotedId: string;

    if (merged.entity_type === "destination") {
      promotedTable = "destinations";
      const { data, error } = await supabase
        .from("destinations")
        .insert({
          slug: merged.slug_suggested,
          name: merged.name,
          name_nepali: merged.name_nepali ?? null,
          tagline: merged.description_short ?? merged.description?.slice(0, 200) ?? null,
          description: merged.description,
          province: merged.province ?? null,
          category: merged.category ?? null,
          elevation_m: merged.elevation_m ?? null,
          coordinates: merged.latitude && merged.longitude
            ? `POINT(${merged.longitude} ${merged.latitude})`
            : null,
          cover_image_url: merged.photos?.[0]?.url ?? null,
          gallery_urls: merged.photos?.map((p: any) => p.url) ?? [],
          is_published: false, // draft
          source: merged.source ?? null,
        })
        .select("id")
        .single();
      if (error) throw error;
      promotedId = data.id;
    } else if (merged.entity_type === "trek") {
      promotedTable = "treks";
      const { data, error } = await supabase
        .from("treks")
        .insert({
          slug: merged.slug_suggested,
          name: merged.name,
          description: merged.description,
          start_point: merged.name,
          cover_image_url: merged.photos?.[0]?.url ?? null,
          status: "draft",
        })
        .select("id")
        .single();
      if (error) throw error;
      promotedId = data.id;
    } else if (merged.entity_type === "adventure") {
      promotedTable = "adventures";
      const { data, error } = await supabase
        .from("adventures")
        .insert({
          slug: merged.slug_suggested,
          name: merged.name,
          description: merged.description,
          cover_image_url: merged.photos?.[0]?.url ?? null,
          status: "draft",
        })
        .select("id")
        .single();
      if (error) throw error;
      promotedId = data.id;
    } else {
      return Response.json({ error: `entity_type ${merged.entity_type} not supported yet` }, { status: 400 });
    }

    // Mark candidate as approved
    await supabase
      .from("discovery_candidates")
      .update({
        status: "approved",
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
        promoted_to_table: promotedTable,
        promoted_to_id: promotedId,
        promoted_at: new Date().toISOString(),
      })
      .eq("id", candidateId);

    return Response.json({
      success: true,
      promotedTo: promotedTable,
      promotedId,
      editUrl: `/admin/${promotedTable}/${promotedId}/edit`,
    });
  } catch (e: any) {
    console.error("[/api/admin/discovery/approve]", e);
    return Response.json({ error: e.message ?? "Approve failed" }, { status: 500 });
  }
}
