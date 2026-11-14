import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { createAdminClient } from "@/lib/supabase/server";
import { factCheck } from "@/lib/social/fact-check";

export const runtime = "nodejs";
export const maxDuration = 30;

// POST { slug, texts: string[] } -> every claim marked supported / unsupported / contradicted against the destination page
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  if (!b || typeof b.slug !== "string" || !Array.isArray(b.texts)) return NextResponse.json({ error: "slug and texts required" }, { status: 400 });
  const texts = b.texts.filter((t: unknown): t is string => typeof t === "string").slice(0, 40).map((t: string) => t.slice(0, 600));
  const { data } = await createAdminClient()
    .from("destinations").select("name,tagline,description,province,best_season").eq("slug", b.slug).eq("is_published", true).maybeSingle();
  if (!data) return NextResponse.json({ error: "Destination not found" }, { status: 404 });
  try {
    const r = await factCheck(texts, { name: data.name, tagline: data.tagline, description: data.description, province: data.province, bestSeason: data.best_season });
    return NextResponse.json(r);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Fact-check failed" }, { status: 502 });
  }
}
