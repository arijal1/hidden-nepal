import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? "draft";
  const platform = url.searchParams.get("platform");

  const supabase = createAdminClient();
  let query = supabase
    .from("social_posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  // Special filter: "scheduled" → approved posts with future scheduled_for
  if (status === "scheduled") {
    query = query.eq("status", "approved").not("scheduled_for", "is", null);
  } else {
    query = query.eq("status", status);
  }

  if (platform) query = query.eq("platform", platform);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true, posts: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const { sessionClaims, userId } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { id, action, edits, rejectionReason } = await req.json();
    if (!id || !action) return Response.json({ error: "id and action required" }, { status: 400 });

    const supabase = createAdminClient();
    const update: any = { updated_at: new Date().toISOString() };

    if (action === "approve") {
      Object.assign(update, edits ?? {}, {
        status: "approved",
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
      });
    } else if (action === "reject") {
      Object.assign(update, {
        status: "rejected",
        rejection_reason: rejectionReason ?? null,
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
      });
    } else if (action === "edit") {
      Object.assign(update, edits ?? {});
    } else {
      return Response.json({ error: "Invalid action" }, { status: 400 });
    }

    const { error } = await supabase.from("social_posts").update(update).eq("id", id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ success: true });
  } catch (e: any) {
    return Response.json({ error: e.message ?? "Update failed" }, { status: 500 });
  }
}
