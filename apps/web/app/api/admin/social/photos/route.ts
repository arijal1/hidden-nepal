import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { searchCommonsPhotos } from "@/lib/social/commons";

export const runtime = "nodejs";

// GET /api/admin/social/photos?q=Phewa Lake Pokhara  — licence-checked Commons photos with credit lines
export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length > 120) return NextResponse.json({ error: "q required" }, { status: 400 });
  try {
    const photos = await searchCommonsPhotos(q, { limit: 12 });
    return NextResponse.json({ query: q, count: photos.length, photos });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Commons lookup failed" }, { status: 502 });
  }
}
