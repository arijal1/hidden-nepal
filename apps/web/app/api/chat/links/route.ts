import { NextResponse } from "next/server";
import { getEntries } from "@/lib/chat/knowledge";

export const runtime = "nodejs";
export const revalidate = 3600;

// Name -> URL map so the chat can turn any place name in a reply into a link.
export async function GET() {
  const entries = await getEntries();
  const seen = new Set<string>();
  const links: { n: string; u: string }[] = [];
  for (const e of entries) {
    const key = e.name.toLowerCase();
    if (e.name.length < 4 || seen.has(key)) continue;
    seen.add(key);
    links.push({ n: e.name, u: `/${e.type}/${e.slug}` });
  }
  return NextResponse.json({ links }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
