import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function checkAuth() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  return role === "admin";
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ routeId: string }> }) {
  if (!(await checkAuth())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { routeId } = await params;
  const body = await req.json();

  const updates: any = {};
  if (body.fromLocation !== undefined) updates.from_location = body.fromLocation;
  if (body.transportType !== undefined) updates.transport_type = body.transportType;
  if (body.durationHours !== undefined) updates.duration_hours = body.durationHours ? parseFloat(body.durationHours) : null;
  if (body.costMinNpr !== undefined) updates.cost_min_npr = body.costMinNpr ? parseInt(body.costMinNpr) : null;
  if (body.costMaxNpr !== undefined) updates.cost_max_npr = body.costMaxNpr ? parseInt(body.costMaxNpr) : null;
  if (body.description !== undefined) updates.description = body.description || null;
  if (body.roadCondition !== undefined) updates.road_condition = body.roadCondition || null;
  if (body.notes !== undefined) updates.notes = body.notes || null;
  if (body.isRecommended !== undefined) updates.is_recommended = !!body.isRecommended;
  if (body.sortOrder !== undefined) updates.sort_order = body.sortOrder;

  const supabase = createAdminClient();
  const { error } = await supabase.from("transport_routes").update(updates).eq("id", routeId);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ routeId: string }> }) {
  if (!(await checkAuth())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { routeId } = await params;
  const supabase = createAdminClient();
  const { error } = await supabase.from("transport_routes").delete().eq("id", routeId);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
