import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { submitToIndexNow } from "@/lib/seo/notify-search-engines";

export const runtime = "nodejs";

// Admin-only: refresh cached pages and ping IndexNow (Bing, Yandex) for all published destinations.
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data } = await createAdminClient().from("destinations").select("slug").eq("is_published", true);
  const slugs = (data ?? []).map((d: { slug: string }) => d.slug);
  for (const s of slugs) revalidatePath(`/destinations/${s}`);
  revalidatePath("/destinations");
  const r = await submitToIndexNow([...slugs.map((s) => `/destinations/${s}`), "/destinations", "/sitemap.xml"]);
  const msg = r.ok ? `submitted ${slugs.length} pages` : `failed: ${r.error ?? r.status}`;
  return NextResponse.redirect(new URL(`/admin/social/connections?seo=${encodeURIComponent(msg)}`, "https://hideoutnepal.com"), 303);
}
