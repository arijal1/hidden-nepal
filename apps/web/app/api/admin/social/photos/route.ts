import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { searchCommonsPhotos, type CommonsDiag } from "@/lib/social/commons";

export const runtime = "nodejs";

// GET /api/admin/social/photos?q=Phewa Lake Pokhara  — licence-checked Commons photos with credit lines
export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length > 120) return NextResponse.json({ error: "q required" }, { status: 400 });
  try {
    const diag: CommonsDiag = { files: 0, noInfo: 0, badMime: 0, tooSmall: 0, licenseRejected: 0, licensesSeen: [], queries: [] };
    const photos = await searchCommonsPhotos(q, { limit: 12 }, diag);
    return NextResponse.json({ query: q, count: photos.length, photos, diag });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Commons lookup failed" }, { status: 502 });
  }
}
