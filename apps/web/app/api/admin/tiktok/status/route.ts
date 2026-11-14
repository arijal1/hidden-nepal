import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { tiktokConfigured, tiktokConnection } from "@/lib/social/tiktok";

export const runtime = "nodejs";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return NextResponse.json({ configured: tiktokConfigured(), ...(await tiktokConnection()) });
}
