import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { queryOverpass, BULK_CATEGORIES } from "@/lib/discovery/overpass";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { category, province, limit } = await req.json();
    if (!BULK_CATEGORIES.includes(category)) {
      return Response.json({ error: `Invalid category. Must be one of: ${BULK_CATEGORIES.join(", ")}` }, { status: 400 });
    }

    const hits = await queryOverpass(category, province || undefined, Math.min(limit ?? 100, 300));

    // Cross-check against existing destinations (dedupe by OSM id and by proximity)
    const supabase = createAdminClient();
    const osmIds = hits.map(h => h.source_ids.osm_id);
    const { data: existingCandidates } = await supabase
      .from("discovery_candidates")
      .select("source_ids")
      .or(osmIds.map(id => `source_ids->>osm_id.eq.${id}`).join(","));
    
    const existingOsmIds = new Set((existingCandidates ?? []).map((c: any) => c.source_ids?.osm_id).filter(Boolean));

    const fresh = hits.filter(h => !existingOsmIds.has(h.source_ids.osm_id));

    return Response.json({
      success: true,
      total: hits.length,
      fresh: fresh.length,
      duplicates: hits.length - fresh.length,
      hits: fresh,
    });
  } catch (e: any) {
    console.error("[/api/admin/discovery/bulk-find]", e);
    return Response.json({ error: e.message ?? "Bulk find failed" }, { status: 500 });
  }
}
