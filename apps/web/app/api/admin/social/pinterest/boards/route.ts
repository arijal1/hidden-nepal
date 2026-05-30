import { auth } from "@clerk/nextjs/server";
import { listBoards, createBoard } from "@/lib/social/pinterest";

export const runtime = "nodejs";

export async function GET() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const boards = await listBoards();
    return Response.json({ success: true, boards });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { name, description, privacy } = await req.json();
    if (!name) return Response.json({ error: "name required" }, { status: 400 });
    const board = await createBoard(name, description, privacy);
    return Response.json({ success: true, board });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
