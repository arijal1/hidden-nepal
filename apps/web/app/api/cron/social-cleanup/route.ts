import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  // Vercel Cron auth
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Delete approved-but-not-published drafts older than 1 day (stale)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Delete approved posts older than 1 day, BUT keep ones scheduled for the future
  const { data: stale, error: sErr } = await supabase
    .from("social_posts")
    .delete()
    .eq("status", "approved")
    .lt("created_at", oneDayAgo)
    .or("scheduled_for.is.null,scheduled_for.lt." + new Date().toISOString())
    .select("id");

  if (sErr) return Response.json({ error: sErr.message }, { status: 500 });

  // Also clean up rejected and failed older than 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: oldFails } = await supabase
    .from("social_posts")
    .delete()
    .in("status", ["rejected", "failed", "draft"])
    .lt("created_at", sevenDaysAgo)
    .select("id");

  return Response.json({
    success: true,
    staleApprovedDeleted: stale?.length ?? 0,
    oldFailsDeleted: oldFails?.length ?? 0,
  });
}
