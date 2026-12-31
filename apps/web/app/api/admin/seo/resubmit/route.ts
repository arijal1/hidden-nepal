import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { submitToIndexNow } from "@/lib/seo/notify-search-engines";

export const runtime = "nodejs";

// Admin-only: refresh cached pages + sitemap and ping IndexNow (Bing, Yandex) for all published content.
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const supabase = createAdminClient();
  const [dests, treks, adventures, festivals, guides] = await Promise.all([
    supabase.from("destinations").select("slug").eq("is_published", true),
    supabase.from("treks").select("slug").eq("is_published", true),
    supabase.from("adventures").select("slug").eq("is_published", true),
    supabase.from("festivals").select("slug").eq("is_published", true),
    supabase.from("guides").select("slug").not("published_at", "is", null),
  ]);

  const urls = [
    "/destinations",
    "/treks",
    "/adventures",
    "/festivals",
    "/guides",
    "/explore",
    "/explore/provinces",
    "/sitemap.xml",
    ...(dests.data ?? []).map((r: { slug: string }) => `/destinations/${r.slug}`),
    ...(treks.data ?? []).map((r: { slug: string }) => `/treks/${r.slug}`),
    ...(adventures.data ?? []).map((r: { slug: string }) => `/adventures/${r.slug}`),
    ...(festivals.data ?? []).map((r: { slug: string }) => `/festivals/${r.slug}`),
    ...(guides.data ?? []).map((r: { slug: string }) => `/guides/${r.slug}`),
  ];

  for (const path of urls) revalidatePath(path);
  const r = await submitToIndexNow(urls);
  const msg = r.ok ? `submitted ${urls.length} URLs` : `failed: ${r.error ?? r.status}`;
  return NextResponse.redirect(new URL(`/admin/social/connections?seo=${encodeURIComponent(msg)}`, "https://hideoutnepal.com"), 303);
}
