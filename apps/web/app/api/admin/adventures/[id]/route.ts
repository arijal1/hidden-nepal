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

  const { data: existing } = await supabase.from("adventures").select("slug, is_published").eq("id", id).single();

  const { error } = await supabase.from("adventures").update({ ...stripProtected(body), updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  try {
    const slug = body.slug ?? existing?.slug;
    const published = body.is_published ?? existing?.is_published;
    if (slug) {
      revalidatePath(`/adventures/${slug}`);
      revalidatePath("/adventures");
      revalidatePath("/sitemap.xml");
      if (published) notifyContentChange({ type: "adventure", slug }).catch(() => null);
    }
  } catch {}

  return Response.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const supabase = createAdminClient();
  const { error } = await supabase.from("adventures").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
