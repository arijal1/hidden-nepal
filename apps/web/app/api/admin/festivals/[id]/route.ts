import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { notifyContentChange } from "@/lib/seo/notify-search-engines";
import { stripProtected } from "@/lib/security/fields";

export const runtime = "nodejs";

async function checkAdmin() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  return role === "admin";
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const supabase = createAdminClient();

  // Fetch slug for cache invalidation
  const { data: existing } = await supabase.from("festivals").select("slug").eq("id", id).single();

  const { error } = await supabase.from("festivals").update({ ...stripProtected(body), updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Invalidate ISR cache + notify search engines
  try {
    if (existing?.slug) {
      revalidatePath(`/festivals/${existing.slug}`);
      revalidatePath("/sitemap.xml");
      const published = body.is_published;
      if (published) notifyContentChange({ type: "festival", slug: existing.slug }).catch(() => null);
    }
    revalidatePath("/festivals");
  } catch {}

  return Response.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const supabase = createAdminClient();
  const { error } = await supabase.from("festivals").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
