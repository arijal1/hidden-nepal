import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { multiSourceSearch } from "@/lib/discovery/aggregator";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const { userId, sessionClaims } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  // Admin role gate
  const role = (sessionClaims?.metadata as any)?.role ?? (sessionClaims?.publicMetadata as any)?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { query } = await req.json();
    if (!query || typeof query !== "string" || query.length < 2) {
      return Response.json({ error: "Query too short" }, { status: 400 });
    }

    const hits = await multiSourceSearch(query.trim());
    return Response.json({ success: true, count: hits.length, hits });
  } catch (e: any) {
    console.error("[/api/admin/discovery/search]", e);
    return Response.json({ error: e.message ?? "Search failed" }, { status: 500 });
  }
}
