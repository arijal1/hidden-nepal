import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/require-admin";
import { factCheck } from "@/lib/social/fact-check";
import { loadCommunityEntity } from "@/lib/social/community-source";
import type { CommunityEntityType } from "@/lib/social/community-series";

export const runtime = "nodejs";
export const maxDuration = 30;

const VALID_TYPES = new Set<CommunityEntityType>(["destination", "trek", "festival", "adventure"]);

// POST { slug, entityType?, texts: string[] } -> every claim marked supported / unsupported / contradicted against the entity's DB record
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  if (!b || typeof b.slug !== "string" || !Array.isArray(b.texts)) return NextResponse.json({ error: "slug and texts required" }, { status: 400 });
  const entityType: CommunityEntityType = VALID_TYPES.has(b.entityType) ? b.entityType : "destination";
  const texts = b.texts.filter((t: unknown): t is string => typeof t === "string").slice(0, 40).map((t: string) => t.slice(0, 4000));
  const loaded = await loadCommunityEntity(entityType, b.slug);
  if (!loaded) return NextResponse.json({ error: `${entityType} not found` }, { status: 404 });
  const src = loaded.source;
  const combinedDescription = [...(src.extraFacts ?? []), src.description ?? ""].filter(Boolean).join("\n");
  try {
    const r = await factCheck(texts, {
      name: src.name,
      tagline: src.tagline,
      description: combinedDescription,
      province: src.province,
      bestSeason: src.bestSeason,
    });
    return NextResponse.json(r);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Fact-check failed" }, { status: 502 });
  }
}
