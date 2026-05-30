import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { hits, entityType } = await req.json();
    if (!Array.isArray(hits) || !["destination","trek","adventure","festival"].includes(entityType)) {
      return Response.json({ error: "Invalid input" }, { status: 400 });
    }

    const supabase = createAdminClient();

    const rows = hits.map((h: any) => ({
      source: h.source,
      source_ids: h.source_ids ?? {},
      discovered_via: "bulk_search",
      discovery_query: h.category ?? "bulk",
      entity_type: entityType,
      category: h.category,
      name: h.name,
      name_nepali: h.name_nepali,
      name_alt: h.name_alt ?? [],
      slug_suggested: slugify(h.name),
      latitude: h.latitude,
      longitude: h.longitude,
      elevation_m: h.elevation_m,
      description: h.description,
      description_short: h.description?.slice(0, 200),
      photos: h.photos ?? [],
      confidence_score: 50, // bulk = medium confidence baseline
      confidence_reasons: ["From OSM Overpass bulk query"],
      has_wikipedia: !!h.wikipedia_title,
      has_wikidata: !!h.wikidata_qid,
      has_photos: false,
      source_count: 1,
      raw_data: h,
      status: "pending",
    }));

    // Plain insert — duplicates already filtered by /bulk-find
    // If a unique index violation occurs (race condition), skip those rows
    const { data, error } = await supabase
      .from("discovery_candidates")
      .insert(rows)
      .select("id");

    if (error) {
      console.error(error);
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ success: true, added: data?.length ?? 0, requested: rows.length });
  } catch (e: any) {
    console.error("[bulk-add]", e);
    return Response.json({ error: e.message ?? "Bulk add failed" }, { status: 500 });
  }
}
