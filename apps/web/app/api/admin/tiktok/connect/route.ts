import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { tiktokAuthUrl, tiktokConfigured } from "@/lib/social/tiktok";

export const runtime = "nodejs";

// Starts TikTok OAuth. The state cookie guards the callback against forged requests.
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  if (!tiktokConfigured()) return NextResponse.json({ error: "Set TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in Vercel first." }, { status: 400 });
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(tiktokAuthUrl(state));
  res.cookies.set("tt_state", state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
