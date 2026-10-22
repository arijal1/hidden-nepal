import { NextRequest } from "next/server";
import sharp from "sharp";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

const ALLOWED_HOSTS = [
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "images.unsplash.com",
  "res.cloudinary.com",
  "live.staticflickr.com",
];

export async function GET(req: NextRequest) {
  const limited = rateLimit(req, "img-proxy", 120, 60000);
  if (limited) return limited;
  const url = new URL(req.url);
  const src = url.searchParams.get("url");
  const w = parseInt(url.searchParams.get("w") ?? "1080");
  const h = parseInt(url.searchParams.get("h") ?? "1080");

  if (!src) return new Response("Missing url", { status: 400 });

  // Whitelist check
  try {
    const parsed = new URL(src);
    // Allow our own Supabase storage too
    const ok = ALLOWED_HOSTS.includes(parsed.host) || parsed.host.endsWith(".supabase.co");
    if (!ok) return new Response("Host not allowed", { status: 403 });
  } catch {
    return new Response("Invalid URL", { status: 400 });
  }

  try {
    const r = await fetch(src);
    if (!r.ok) return new Response(`Source fetch failed: ${r.status}`, { status: 502 });
    const buf = Buffer.from(await r.arrayBuffer());

    const output = await sharp(buf)
      .resize(w, h, { fit: "cover", position: sharp.strategy.attention })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();

    return new Response(output, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (e: any) {
    return new Response(`Processing failed: ${e.message}`, { status: 500 });
  }
}
