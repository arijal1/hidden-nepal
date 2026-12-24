import { NextRequest } from "next/server";
import sharp from "sharp";
import TextToSVG from "text-to-svg";
import path from "path";
import fs from "fs";

export const runtime = "nodejs";
export const maxDuration = 30;

// 1080x1350 (4:5) carousel slide. Photo hosts are restricted to Wikimedia.
// ?kind=slide|credits &n=2 &total=6 &h=Headline &b=Body &image=<wikimedia url> &credits=a|b|c
const W = 1080, H = 1350, BG = "#0a0f17", ACCENT = "#c8283c", PAPER = "#faf7f2", INK = "#161b22";
// Brand type: Lora Bold for headlines, Fira Sans for labels and body.
const fonts: Record<string, any> = {};
const font = (name: "serif" | "sans" | "sansMed" = "sans") =>
  (fonts[name] ??= (TextToSVG as any).loadSync(path.join(process.cwd(), "public", "fonts", { serif: "Lora-Bold.ttf", sans: "FiraSans-Bold.ttf", sansMed: "FiraSans-Medium.ttf" }[name])));
const esc = (s: string) => s.replace(/[<>&]/g, "");

function txt(t: string, x: number, y: number, size: number, fill: string, f: "serif" | "sans" | "sansMed" = "sans") {
  return font(f).getPath(t, { x, y, fontSize: size, anchor: "left top", attributes: { fill } });
}
function dots(n: number, total: number) {
  const gap = 26, start = (W - (total - 1) * gap) / 2;
  return Array.from({ length: total }, (_, i) => `<circle cx="${start + i * gap}" cy="${H - 56}" r="${i + 1 === n ? 8 : 5}" fill="${i + 1 === n ? ACCENT : "rgba(255,255,255,0.55)"}"/>`).join("");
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
    const layers: { input: Buffer; top: number; left: number }[] = [];
    if (kind === "credits") {
      base = sharp({ create: { width: W, height: H, channels: 3, background: PAPER } });
      try {
        const logo = await sharp(path.join(process.cwd(), "public", "hideout-logo.png")).resize({ width: 560 }).png().toBuffer();
        const lh = (await sharp(logo).metadata()).height ?? 340;
        layers.push({ input: logo, top: 90, left: Math.round((W - 560) / 2) });
        void lh;
      } catch {}
      svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        ${txt("PHOTO CREDITS", 90, 480, 28, ACCENT, "sans")}
        <rect x="90" y="526" width="90" height="6" fill="${ACCENT}"/>
        ${credits.flatMap((c, i) => wrap(c, 50, 2).map((l, j) => txt(l, 90, 570 + i * 110 + j * 42, 31, j ? "#6b7280" : INK, "sansMed"))).join("")}
        ${txt("Save this for your Nepal list", 90, H - 220, 52, INK, "serif")}
        <rect x="90" y="${H - 130}" width="420" height="72" rx="36" fill="${ACCENT}"/>
        ${txt("hideoutnepal.com", 90 + 54, H - 114, 36, "#ffffff", "sans")}
      </svg>`;
    } else {
      const first = n === 1;
      const hl = wrap(h, first ? 15 : 20, 5), size = first ? 104 : 74, lh = Math.round(size * 1.16);
      const bl = first ? [] : wrap(b, 44, 5);
      const top = H - 190 - bl.length * 54 - hl.length * lh - (bl.length ? 34 : 0);
      svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${BG}" stop-opacity="0.45"/><stop offset="22%" stop-color="${BG}" stop-opacity="0"/>
          <stop offset="38%" stop-color="${BG}" stop-opacity="0"/><stop offset="100%" stop-color="${BG}" stop-opacity="0.96"/>
        </linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>
        <rect x="84" y="${top - 44}" width="120" height="8" rx="4" fill="${ACCENT}"/>
        ${hl.map((l, i) => txt(l, 84, top + i * lh, size, "#ffffff", "serif")).join("")}
        ${bl.map((l, i) => txt(l, 84, top + hl.length * lh + 34 + i * 54, 38, "rgba(255,255,255,0.9)", "sansMed")).join("")}
        <circle cx="94" cy="94" r="8" fill="${ACCENT}"/>
        ${txt("HIDEOUT NEPAL", 118, 74, 30, "#ffffff", "sans")}
        ${first ? `<rect x="${W - 318}" y="${H - 108}" width="234" height="62" rx="31" fill="${ACCENT}"/>${txt("SWIPE", W - 318 + 44, H - 94, 30, "#ffffff", "sans")}<path d="M ${W - 318 + 154} ${H - 77} h 36 m -14 -14 l 14 14 l -14 14" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : `<rect x="${W - 190}" y="54" width="106" height="52" rx="26" fill="rgba(0,0,0,0.45)"/>${txt(`${n} / ${total}`, W - 190 + 24, 66, 28, "#ffffff", "sans")}`}
        ${dots(n, total)}
      </svg>`;
    }
    layers.push({ input: Buffer.from(svg), top: 0, left: 0 });
    const out = await base.composite(layers).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(out), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" } });
  } catch (e: any) {
    return new Response(`Failed: ${e.message}`, { status: 500 });
  }
}
