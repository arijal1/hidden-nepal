import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function slugify(s: string): string {
  return s.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { hit, entityType } = await req.json();
    if (!hit || !["destination", "trek", "adventure", "festival"].includes(entityType)) {
      return Response.json({ error: "Invalid input" }, { status: 400 });
    }

    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("discovery_candidates")
      .insert({
        source: hit.source,
        source_ids: hit.source_ids ?? {},
        discovered_via: "manual_search",
        discovery_query: hit.name,
        entity_type: entityType,
        category: hit.category,
        name: hit.name,
        name_nepali: hit.name_nepali,
        name_alt: hit.name_alt ?? [],
        slug_suggested: slugify(hit.name),
        latitude: hit.latitude,
        longitude: hit.longitude,
        elevation_m: hit.elevation_m,
        description: hit.description,
        description_short: hit.description?.slice(0, 200),
        photos: hit.photos ?? [],
        confidence_score: hit.confidence_score ?? 0,
        confidence_reasons: hit.confidence_reasons ?? [],
        has_wikipedia: hit.has_wikipedia ?? false,
        has_wikidata: !!hit.wikidata_qid,
        has_photos: hit.has_photos ?? false,
        source_count: hit.source_count ?? 1,
        raw_data: hit,
        status: "pending",
      })
      .select("id")
      .single();

    if (error) {
      // Duplicate detection (OSM ID or Wikidata QID unique)
      if (error.code === "23505") {
        return Response.json({ success: false, error: "Already in queue", duplicate: true });
      }
      throw error;
    }

    return Response.json({ success: true, id: data.id });
  } catch (e: any) {
    console.error("[/api/admin/discovery/queue/add]", e);
    return Response.json({ error: e.message ?? "Failed to add" }, { status: 500 });
  }
}
