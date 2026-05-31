import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function checkAuth() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  return role === "admin";
}

// List all transport routes for a destination
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAuth())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("transport_routes")
    .select("*")
    .eq("destination_id", id)
    .order("sort_order", { ascending: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true, routes: data ?? [] });
}

// Create a new transport route
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAuth())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id: destinationId } = await params;
  const body = await req.json();

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("transport_routes")
    .insert({
      destination_id: destinationId,
      from_location: body.fromLocation,
      transport_type: body.transportType,
      duration_hours: body.durationHours ? parseFloat(body.durationHours) : null,
      cost_min_npr: body.costMinNpr ? parseInt(body.costMinNpr) : null,
      cost_max_npr: body.costMaxNpr ? parseInt(body.costMaxNpr) : null,
      description: body.description || null,
      road_condition: body.roadCondition || null,
      notes: body.notes || null,
      is_recommended: !!body.isRecommended,
      sort_order: body.sortOrder ?? 0,
    })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true, route: data });
}
