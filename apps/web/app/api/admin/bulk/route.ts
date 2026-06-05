import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const maxDuration = 60;

type Resource = "destinations" | "treks" | "adventures" | "festivals";
type Action = "publish" | "unpublish" | "delete" | "feature" | "unfeature";

const VALID_RESOURCES: Resource[] = ["destinations", "treks", "adventures", "festivals"];
const VALID_ACTIONS: Action[] = ["publish", "unpublish", "delete", "feature", "unfeature"];

export async function POST(req: NextRequest) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { resource, action, ids } = body as { resource: Resource; action: Action; ids: string[] };

  if (!VALID_RESOURCES.includes(resource)) return Response.json({ error: "Invalid resource" }, { status: 400 });
  if (!VALID_ACTIONS.includes(action)) return Response.json({ error: "Invalid action" }, { status: 400 });
  if (!Array.isArray(ids) || ids.length === 0) return Response.json({ error: "No ids provided" }, { status: 400 });

  const supabase = createAdminClient();

  try {
    if (action === "delete") {
      const { error } = await supabase.from(resource).delete().in("id", ids);
      if (error) throw error;
    } else {
      const updates: any = {};
      if (action === "publish") updates.is_published = true;
      if (action === "unpublish") updates.is_published = false;
      if (action === "feature") updates.is_featured = true;
      if (action === "unfeature") updates.is_featured = false;
      updates.updated_at = new Date().toISOString();
      const { error } = await supabase.from(resource).update(updates).in("id", ids);
      if (error) throw error;
    }

    // Revalidate listings + sitemap (publish/unpublish changes visibility)
    try {
      revalidatePath(`/${resource}`);
      revalidatePath(`/admin/${resource}`);
      if (action === "publish" || action === "unpublish") {
        revalidatePath("/sitemap.xml");
      }
    } catch {}

    return Response.json({ success: true, action, count: ids.length });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
