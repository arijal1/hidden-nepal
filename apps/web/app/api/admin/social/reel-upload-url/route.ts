import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// POST -> signed upload target in the public 'reels' bucket. The browser uploads the MP4 straight to storage.
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = createAdminClient();
  const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.mp4`;
  const { data, error } = await db.storage.from("reels").createSignedUploadUrl(path);
  if (error || !data) return NextResponse.json({ error: error?.message ?? "Could not create upload URL" }, { status: 500 });
  const { data: pub } = db.storage.from("reels").getPublicUrl(path);
  return NextResponse.json({ path, token: data.token, publicUrl: pub.publicUrl });
}
