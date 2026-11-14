import { NextRequest } from "next/server";
import sharp from "sharp";
import TextToSVG from "text-to-svg";
import path from "path";
import fs from "fs";

export const runtime = "nodejs";
export const maxDuration = 30;

// 1080x1350 (4:5) carousel slide. Photo hosts are restricted to Wikimedia.
// ?kind=slide|credits &n=2 &total=6 &h=Headline &b=Body &image=<wikimedia url> &credits=a|b|c
const W = 1080, H = 1350, BG = "#0a0f17", ACCENT = "#10b981";
let tts: any = null;
const font = () => (tts ??= (TextToSVG as any).loadSync(path.join(process.cwd(), "public", "fonts", "InterVariable.ttf")));
const esc = (s: string) => s.replace(/[<>&]/g, "");

function txt(t: string, x: number, y: number, size: number, fill: string) {
  return font().getPath(t, { x, y, fontSize: size, anchor: "left top", attributes: { fill } });
}
function wrap(text: string, max: number, maxLines: number): string[] {
  const out: string[] = []; let cur = "";
  for (const w of text.split(/\s+/)) {
    if ((cur + " " + w).trim().length <= max) cur = (cur + " " + w).trim();
    else { if (cur) out.push(cur); cur = w; if (out.length >= maxLines - 1) break; }
  }
  if (cur && out.length < maxLines) out.push(cur);
  return out;
}

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams;
  const kind = q.get("kind") ?? "slide";
  const n = Math.max(1, parseInt(q.get("n") ?? "1", 10) || 1);
  const total = Math.max(n, parseInt(q.get("total") ?? "6", 10) || 6);
  const h = esc((q.get("h") ?? "").slice(0, 90));
  const b = esc((q.get("b") ?? "").slice(0, 160));
  const image = q.get("image") ?? "";
  const credits = (q.get("credits") ?? "").split("|").map(esc).filter(Boolean).slice(0, 8);

  try {
    let base = sharp({ create: { width: W, height: H, channels: 3, background: BG } });
    if (kind === "slide" && image) {
      let host = ""; try { host = new URL(image).hostname; } catch {}
      if (/(^|\.)wikimedia\.org$/.test(host)) {
        const r = await fetch(image, { headers: { "User-Agent": "HideoutNepalBot/1.0 (https://hideoutnepal.com)" } });
        if (r.ok) base = sharp(Buffer.from(await r.arrayBuffer())).resize(W, H, { fit: "cover", position: sharp.strategy.attention });
      }
    }

    let svg: string;
    if (kind === "credits") {
      svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        ${txt("PHOTO CREDITS", 80, 140, 28, ACCENT)}
        ${credits.flatMap((c, i) => wrap(c, 52, 2).map((l, j) => txt(l, 80, 220 + i * 120 + j * 38, 28, j ? "rgba(255,255,255,0.6)" : "#ffffff"))).join("")}
        ${txt("Wikimedia Commons · hideoutnepal.com", 80, H - 120, 26, "rgba(255,255,255,0.5)")}
      </svg>`;
    } else {
      const first = n === 1;
      const hl = wrap(h, first ? 16 : 20, 5), size = first ? 96 : 76, lh = size + 14;
      const bl = first ? [] : wrap(b, 34, 4);
      const top = H - 170 - bl.length * 50 - hl.length * lh - (bl.length ? 30 : 0);
      svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="35%" stop-color="${BG}" stop-opacity="0"/><stop offset="100%" stop-color="${BG}" stop-opacity="0.95"/>
        </linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>
        <rect x="80" y="${top - 40}" width="90" height="6" fill="${ACCENT}"/>
        ${hl.map((l, i) => txt(l, 80, top + i * lh, size, "#ffffff")).join("")}
        ${bl.map((l, i) => txt(l, 80, top + hl.length * lh + 30 + i * 50, 36, "rgba(255,255,255,0.82)")).join("")}
        ${txt(`${n}/${total}`, W - 190, 70, 30, "rgba(255,255,255,0.8)")}
        ${txt(first ? "SWIPE →" : "HIDEOUT NEPAL", 80, H - 90, 26, ACCENT)}
      </svg>`;
    }
    const out = await base.composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(out), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" } });
  } catch (e: any) {
    return new Response(`Failed: ${e.message}`, { status: 500 });
  }
}
