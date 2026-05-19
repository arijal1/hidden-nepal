import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyLocation } from "@/lib/content/verifyLocation";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const applyUpdates = body.apply === true;

  const supabase = createAdminClient();
  const { data: dest, error } = await supabase.from("destinations").select("*").eq("id", id).single();
  if (error || !dest) return Response.json({ error: "Not found" }, { status: 404 });

  // Run verification
  const result = await verifyLocation(dest.name);
  if (!result) {
    return Response.json({
      success: false,
      verified: false,
      message: "No cross-source matches found for this destination",
    });
  }

  // Build suggested updates
  const suggestions: Record<string, { current: any; suggested: any }> = {};

  if (result.coordinates && dest.coordinates) {
    // Compare coords (skipping for now since parsing PostGIS is complex)
  }

  if (result.elevation && !dest.elevation_m) {
    suggestions.elevation_m = { current: dest.elevation_m, suggested: result.elevation };
  }

  if (result.nameNepali && !dest.name_nepali) {
    suggestions.name_nepali = { current: dest.name_nepali, suggested: result.nameNepali };
  }

  // Always update trust_score and last_verified_at
  const updates: any = {
    trust_score: result.trustScore,
    last_verified_at: new Date().toISOString(),
  };

  if (applyUpdates) {
    Object.entries(suggestions).forEach(([k, v]) => {
      if (v.suggested) updates[k] = v.suggested;
    });
  }

  await supabase.from("destinations").update(updates).eq("id", id);

  return Response.json({
    success: true,
    verified: true,
    trustScore: result.trustScore,
    trustReasons: result.trustReasons,
    warnings: result.warnings,
    sources: Object.keys(result.sources).filter(k => (result.sources as any)[k]),
    suggestions,
    appliedUpdates: applyUpdates ? Object.keys(updates).filter(k => k !== 'trust_score' && k !== 'last_verified_at') : [],
  });
}
