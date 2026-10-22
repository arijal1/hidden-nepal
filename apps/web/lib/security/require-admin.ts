import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/** Returns a 401/403 response to send back, or null when the caller is an admin. */
export async function requireAdmin(): Promise<NextResponse | null> {
  const { userId, sessionClaims } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  if (role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return null;
}
