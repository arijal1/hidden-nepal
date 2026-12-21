import { NextRequest } from "next/server";
import sharp, { type Sharp, type OverlayOptions } from "sharp";
import TextToSVG from "text-to-svg";
import path from "path";
import fs from "fs";

export const runtime = "nodejs";
export const maxDuration = 30;

const BG = "#0a0f17";
const ACCENT = "#10b981";
const W = 1080;
const H = 1080;

// Load Inter font once
let textToSVG: any = null;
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

// Render text as SVG path
function renderText(text: string, opts: {
  x: number;
  y: number;
  fontSize: number;
  fill: string;
  weight?: number;
  letterSpacing?: number;
  anchor?: string;
}): string {
  const renderer = getFontRenderer();
  // text-to-svg doesn't expose weight directly; we use Inter Variable's default rendering
  return renderer.getPath(text, {
    x: opts.x,
    y: opts.y,
    fontSize: opts.fontSize,
    anchor: opts.anchor ?? "top",
    attributes: {
      fill: opts.fill,
    },
  });
}

// Word-wrap helper
function wrap(text: string, maxCharsPerLine: number, maxLines = 6): string[] {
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

function brandBadgeSvg(_x: number, _y: number): string {
  // Logo composited as image layer instead of text — see GET handler
  return "";
}

function gradientDefs(): string {
  return `
    <defs>
      <linearGradient id="overlay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BG}" stop-opacity="0.5" />
        <stop offset="40%" stop-color="${BG}" stop-opacity="0.35" />
        <stop offset="75%" stop-color="${BG}" stop-opacity="0.85" />
        <stop offset="100%" stop-color="${BG}" stop-opacity="0.98" />
      </linearGradient>
      <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BG}" stop-opacity="0.7" />
        <stop offset="100%" stop-color="${BG}" stop-opacity="0" />
      </linearGradient>
    </defs>
  `;
}

function buildQuoteSvg(opts: { text: string; subtitle: string; destination: string; province: string }): string {
  const lines = wrap(opts.text, 22, 5);
  const lineHeight = 84;
  const textStartY = 460 - (lines.length * lineHeight) / 2;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <line x1="80" y1="115" x2="130" y2="115" stroke="${ACCENT}" stroke-width="3" />
    ${renderText(opts.destination ? `FROM ${opts.destination.toUpperCase()}` : "DISCOVER NEPAL", { x: 146, y: 103, fontSize: 20, fill: ACCENT })}
    
    ${renderText('"', { x: 80, y: 200, fontSize: 240, fill: ACCENT })}
    
    ${lines.map((line, i) => renderText(line, { x: 80, y: textStartY + i * lineHeight, fontSize: 68, fill: "#ffffff" })).join("\n")}
    
    <line x1="80" y1="920" x2="1000" y2="920" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    ${opts.subtitle ? renderText(`— ${opts.subtitle}`, { x: 80, y: 940, fontSize: 26, fill: "rgba(255,255,255,0.7)" }) : ""}
    ${opts.province ? renderText(`${opts.province}, Nepal`, { x: 80, y: 980, fontSize: 22, fill: "rgba(255,255,255,0.45)" }) : ""}
    ${brandBadgeSvg(740, 1000)}
  </svg>`;
}

function buildStatSvg(opts: { text: string; subtitle: string; destination: string; province: string }): string {
  const labelLines = opts.subtitle ? wrap(opts.subtitle, 30, 2) : [];
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <circle cx="100" cy="113" r="9" stroke="${ACCENT}" stroke-width="3" fill="none" />
    ${renderText((opts.destination || "BY THE NUMBERS").toUpperCase(), { x: 125, y: 103, fontSize: 22, fill: ACCENT })}
    
    ${renderText(opts.text, { x: 80, y: 350, fontSize: 240, fill: "#ffffff" })}
    
    ${labelLines.map((line, i) => renderText(line, { x: 80, y: 640 + i * 52, fontSize: 40, fill: "rgba(255,255,255,0.78)" })).join("\n")}
    
    <line x1="80" y1="920" x2="1000" y2="920" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    ${opts.province ? renderText(`${opts.province}, Nepal`, { x: 80, y: 960, fontSize: 22, fill: "rgba(255,255,255,0.45)" }) : ""}
    ${brandBadgeSvg(740, 1000)}
  </svg>`;
}

function buildFactSvg(opts: { text: string; destination: string; province: string }): string {
  const lines = wrap(opts.text, 28, 6);
  const textStartY = 420 - (lines.length * 70) / 2;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <rect x="80" y="90" width="340" height="62" rx="31" fill="rgba(16,185,129,0.12)" stroke="${ACCENT}" stroke-width="2" />
    ${renderText("?", { x: 108, y: 100, fontSize: 38, fill: ACCENT })}
    ${renderText("DID YOU KNOW", { x: 152, y: 113, fontSize: 22, fill: ACCENT })}
    
    ${lines.map((line, i) => renderText(line, { x: 80, y: textStartY + i * 70, fontSize: 54, fill: "#ffffff" })).join("\n")}
    
    <line x1="80" y1="920" x2="1000" y2="920" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    ${opts.destination ? renderText(opts.destination, { x: 80, y: 945, fontSize: 36, fill: "#ffffff" }) : ""}
    ${opts.province ? renderText(`${opts.province}, Nepal`, { x: 80, y: 990, fontSize: 22, fill: "rgba(255,255,255,0.45)" }) : ""}
    ${brandBadgeSvg(740, 1000)}
  </svg>`;
}

function buildAlertSvg(opts: { text: string; destination: string; province: string }): string {
  const lines = wrap(opts.text, 22, 5);
  const textStartY = 460 - (lines.length * 78) / 2;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <defs>
      <linearGradient id="gemBadge" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${ACCENT}" />
        <stop offset="100%" stop-color="#0891b2" />
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <rect x="80" y="90" width="360" height="68" rx="34" fill="url(#gemBadge)" />
    ${renderText("◆ HIDDEN GEM", { x: 108, y: 110, fontSize: 26, fill: BG })}
    
    ${lines.map((line, i) => renderText(line, { x: 80, y: textStartY + i * 78, fontSize: 70, fill: "#ffffff" })).join("\n")}
    
    <line x1="80" y1="900" x2="1000" y2="900" stroke="${ACCENT}" stroke-width="3" />
    ${opts.destination ? renderText(opts.destination, { x: 80, y: 940, fontSize: 40, fill: "#ffffff" }) : ""}
    ${opts.province ? renderText(`${opts.province}, Nepal`, { x: 80, y: 990, fontSize: 22, fill: "rgba(255,255,255,0.5)" }) : ""}
    ${brandBadgeSvg(740, 1000)}
  </svg>`;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "quote";
  const text = url.searchParams.get("text") ?? "Nepal beyond the postcard.";
  const subtitle = url.searchParams.get("subtitle") ?? "";
  const destination = url.searchParams.get("destination") ?? "";
  const province = url.searchParams.get("province") ?? "";
  const imageUrl = url.searchParams.get("image") ?? "";

  try {
    let svg: string;
    if (type === "stat") svg = buildStatSvg({ text, subtitle, destination, province });
    else if (type === "fact") svg = buildFactSvg({ text, destination, province });
    else if (type === "alert") svg = buildAlertSvg({ text, destination, province });
    else svg = buildQuoteSvg({ text, subtitle, destination, province });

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

    const compositeLayers: OverlayOptions[] = [
      { input: Buffer.from(svg), top: 0, left: 0 },
    ];

    // Add logo at bottom-right
    const logo = getLogoBuffer();
    if (logo) {
      const LOGO_W = 200;
      const resizedLogo = await sharp(logo).resize({ width: LOGO_W, withoutEnlargement: true }).png().toBuffer();
      const meta = await sharp(resizedLogo).metadata();
      const logoH = meta.height ?? 80;
      compositeLayers.push({
        input: resizedLogo,
        top: H - logoH - 50,
        left: W - LOGO_W - 50,
      });
    }

    const composited = await base
      .composite(compositeLayers)
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();

    return new Response(composited, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e: any) {
    console.error("[/api/og/social-v2]", e);
    return new Response(`Failed: ${e.message}`, { status: 500 });
  }
}
