import { NextRequest } from "next/server";
import sharp, { type Sharp, type OverlayOptions } from "sharp";
import TextToSVG from "text-to-svg";
import path from "path";
import fs from "fs";

export const runtime = "nodejs";
export const maxDuration = 30;

const BG = "#0a0f17";
const ACCENT = "#10b981";
const W = 1200;
const H = 630;

let textToSVG: TextToSVG | null = null;
let logoBuffer: Buffer | null = null;

function getLogoBuffer(): Buffer | null {
  if (logoBuffer === null) {
    try {
      const logoPath = path.join(process.cwd(), "public", "hideout-logo-badge.png");
      logoBuffer = fs.readFileSync(logoPath);
    } catch {
      logoBuffer = Buffer.alloc(0);
    }
  }
  return logoBuffer.length > 0 ? logoBuffer : null;
}

function getFontRenderer() {
  if (!textToSVG) {
    const fontPath = path.join(process.cwd(), "public", "fonts", "InterVariable.ttf");
    textToSVG = TextToSVG.loadSync(fontPath);
  }
  return textToSVG;
}

function renderText(text: string, opts: { x: number; y: number; fontSize: number; fill: string; anchor?: string }): string {
  const renderer = getFontRenderer();
  return renderer.getPath(text, {
    x: opts.x,
    y: opts.y,
    fontSize: opts.fontSize,
    anchor: opts.anchor ?? "top",
    attributes: { fill: opts.fill },
  });
}

function wrap(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length <= maxCharsPerLine) {
      current = (current + " " + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function gradientDefs(): string {
  return `
    <defs>
      <linearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BG}" stop-opacity="0" />
        <stop offset="45%" stop-color="${BG}" stop-opacity="0.55" />
        <stop offset="100%" stop-color="${BG}" stop-opacity="0.96" />
      </linearGradient>
      <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BG}" stop-opacity="0.55" />
        <stop offset="100%" stop-color="${BG}" stop-opacity="0" />
      </linearGradient>
    </defs>
  `;
}

function buildSvg(opts: { kicker: string; title: string; meta: string; subtitle: string; hasImage: boolean }): string {
  const titleLines = wrap(opts.title, 30, 2);
  const titleStartY = titleLines.length === 1 ? 400 : 368;
  const lineHeight = 62;
  const afterTitleY = titleStartY + titleLines.length * lineHeight + 6;

  const subtitleLines = opts.subtitle ? wrap(opts.subtitle, 78, 1) : [];

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="${BG}" />
    ${opts.hasImage ? `<rect width="${W}" height="${H}" fill="url(#bottomFade)" />` : ""}
    <rect width="${W}" height="160" fill="url(#topFade)" />

    <line x1="70" y1="76" x2="120" y2="76" stroke="${ACCENT}" stroke-width="3" />
    ${renderText(opts.kicker.toUpperCase(), { x: 136, y: 64, fontSize: 22, fill: ACCENT })}

    ${titleLines.map((line, i) => renderText(line, { x: 70, y: titleStartY + i * lineHeight, fontSize: 56, fill: "#ffffff" })).join("\n")}

    ${opts.meta ? renderText(opts.meta, { x: 70, y: afterTitleY, fontSize: 25, fill: "rgba(255,255,255,0.75)" }) : ""}
    ${subtitleLines.length ? renderText(subtitleLines[0], { x: 70, y: afterTitleY + (opts.meta ? 42 : 0), fontSize: 22, fill: "rgba(255,255,255,0.55)" }) : ""}

    ${renderText("hideoutnepal.com", { x: 70, y: H - 56, fontSize: 22, fill: ACCENT })}
  </svg>`;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const kicker = url.searchParams.get("kicker") ?? "Hideout Nepal";
  const title = url.searchParams.get("title") ?? "Discover Nepal";
  const meta = url.searchParams.get("meta") ?? "";
  const subtitle = url.searchParams.get("subtitle") ?? "";
  const imageUrl = url.searchParams.get("image") ?? "";

  try {
    const hasImage = Boolean(imageUrl);
    const svg = buildSvg({ kicker, title, meta, subtitle, hasImage });

    let base: Sharp;
    if (imageUrl) {
      const r = await fetch(imageUrl);
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        base = sharp(buf).resize(W, H, { fit: "cover", position: sharp.strategy.attention });
      } else {
        base = sharp({ create: { width: W, height: H, channels: 3, background: BG } });
      }
    } else {
      base = sharp({ create: { width: W, height: H, channels: 3, background: BG } });
    }

    const compositeLayers: OverlayOptions[] = [{ input: Buffer.from(svg), top: 0, left: 0 }];

    const logo = getLogoBuffer();
    if (logo) {
      const LOGO_W = 130;
      const resizedLogo = await sharp(logo).resize({ width: LOGO_W, withoutEnlargement: true }).png().toBuffer();
      const meta2 = await sharp(resizedLogo).metadata();
      const logoH = meta2.height ?? 50;
      compositeLayers.push({ input: resizedLogo, top: H - logoH - 40, left: W - LOGO_W - 60 });
    }

    const composited = await base
      .composite(compositeLayers)
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();

    return new Response(composited, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch (e) {
    const err = e as Error;
    console.error("[/api/og/cover]", err);
    return new Response(`Failed: ${err.message}`, { status: 500 });
  }
}
