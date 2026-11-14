import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// POST /api/admin/social/use-cover { slug, url, credit, pageUrl }
// Saves a licence-checked Commons photo as a destination cover, with its credit line.
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { slug, url, credit, pageUrl } = await req.json().catch(() => ({}));
  if (typeof slug !== "string" || typeof url !== "string" || typeof credit !== "string" || typeof pageUrl !== "string") {
    return NextResponse.json({ error: "slug, url, credit, pageUrl required" }, { status: 400 });
  }
  let host = "", pageHost = "";
  try { host = new URL(url).hostname; pageHost = new URL(pageUrl).hostname; } catch { /* handled below */ }
  if (host !== "upload.wikimedia.org" || pageHost !== "commons.wikimedia.org") {
    return NextResponse.json({ error: "Only Wikimedia Commons images are allowed" }, { status: 400 });
  }
  const { error } = await createAdminClient()
    .from("destinations")
    .update({ cover_image_url: url, cover_image_credit: credit.slice(0, 300), cover_image_source_url: pageUrl })
    .eq("slug", slug);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath(`/destinations/${slug}`);
  revalidatePath("/destinations");
  return NextResponse.json({ success: true });
}
