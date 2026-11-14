import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { tiktokExchangeCode } from "@/lib/social/tiktok";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const url = new URL(req.url);
  const back = (msg: string) => NextResponse.redirect(new URL(`/admin/social/connections?tiktok=${encodeURIComponent(msg)}`, "https://hideoutnepal.com"));
  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  if (url.searchParams.get("error")) return back("denied");
  if (!code || !state || state !== req.cookies.get("tt_state")?.value) return back("bad-state");
  try { await tiktokExchangeCode(code); } catch (e: any) { return back("error: " + String(e.message).slice(0, 120)); }
  const res = back("connected");
  res.cookies.delete("tt_state");
  return res;
}
