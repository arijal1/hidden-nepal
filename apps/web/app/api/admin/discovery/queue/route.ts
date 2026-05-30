import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? "pending";
  const entityType = url.searchParams.get("entityType");

  const supabase = createAdminClient();
  let query = supabase
    .from("discovery_candidates")
    .select("*")
    .eq("status", status)
    .order("confidence_score", { ascending: false })
    .limit(100);

  if (entityType) query = query.eq("entity_type", entityType);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ success: true, candidates: data ?? [] });
}
