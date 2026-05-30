import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { sessionClaims, userId } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { candidateId, reason } = await req.json();
    if (!candidateId) return Response.json({ error: "candidateId required" }, { status: 400 });

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("discovery_candidates")
      .update({
        status: "rejected",
        rejection_reason: reason ?? null,
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", candidateId);

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ success: true });
  } catch (e: any) {
    return Response.json({ error: e.message ?? "Reject failed" }, { status: 500 });
  }
}
