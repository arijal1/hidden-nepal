import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { preflight } from "@/lib/social/sanitize";

export const runtime = "nodejs";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = createAdminClient();
  const { data, error } = await db
    .from("social_posts")
    .select("id,platform,title,status,caption,hashtags,scheduled_for,engagement_data,is_carousel,created_at")
    .in("status", ["failed", "approved", "draft"])
    .order("created_at", { ascending: false })
    .limit(150);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const posts = (data ?? []).map((p: any) => {
    const pf = preflight(p);
    const raw = (p.caption ?? "") !== pf.caption || JSON.stringify(p.hashtags ?? []) !== JSON.stringify(pf.hashtags);
    return {
      id: p.id, platform: p.platform, title: p.title, status: p.status, scheduledFor: p.scheduled_for,
      error: p.engagement_data?.error ?? null, caption: p.caption ?? "", cleaned: pf.caption, hashtags: pf.hashtags,
      problems: pf.problems, needsClean: raw, createdAt: p.created_at,
    };
  });
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { action, ids, caption } = (await req.json()) as { action: string; ids: string[]; caption?: string };
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100) return NextResponse.json({ error: "ids required" }, { status: 400 });
  const db = createAdminClient();
  const { data: rows } = await db.from("social_posts").select("*").in("id", ids);
  const out: { id: string; ok: boolean; note?: string }[] = [];
  for (const p of rows ?? []) {
    const edited = ids.length === 1 && typeof caption === "string" ? { ...p, caption } : p;
    const pf = preflight(edited);
    if (action === "delete") {
      if (p.status === "published") { out.push({ id: p.id, ok: false, note: "Published posts are not deleted here" }); continue; }
      await db.from("social_posts").delete().eq("id", p.id);
      out.push({ id: p.id, ok: true });
    } else if (action === "clean" || action === "requeue") {
      const ed = { ...(p.engagement_data ?? {}) };
      const patch: Record<string, unknown> = { caption: pf.caption, hashtags: pf.hashtags };
      if (action === "requeue") {
        if (!pf.ok) { out.push({ id: p.id, ok: false, note: pf.problems.join("; ") }); continue; }
        delete ed.error; delete ed.igContainer; delete ed.igStartedAt;
        Object.assign(patch, { status: "approved", scheduled_for: new Date().toISOString(), rejection_reason: null, engagement_data: ed });
      }
      await db.from("social_posts").update(patch).eq("id", p.id);
      out.push({ id: p.id, ok: true, note: action === "requeue" ? "Queued for the next publisher run" : "Cleaned" });
    }
  }
  return NextResponse.json({ results: out });
}
