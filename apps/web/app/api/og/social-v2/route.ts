import { NextRequest } from "next/server";
import sharp from "sharp";

export const runtime = "nodejs";
export const maxDuration = 30;

const BG = "#0a0f17";
const ACCENT = "#10b981";

const W = 1080;
const H = 1080;

// Escape XML special chars
function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// Word-wrap text to fit within a given character width, returns array of lines
function wrap(text: string, maxCharsPerLine: number, maxLines: number = 6): string[] {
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

function brandBadgeSvg(x: number, y: number): string {
  return `
    <circle cx="${x + 6}" cy="${y - 2}" r="6" fill="${ACCENT}" />
    <text x="${x + 22}" y="${y + 2}" font-family="-apple-system,system-ui,sans-serif" font-size="22" font-weight="700" fill="#ffffff" letter-spacing="3">HIDEOUT NEPAL</text>
  `;
}

function gradientDefs(): string {
  return `
    <defs>
      <linearGradient id="overlay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BG}" stop-opacity="0.45" />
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
  const lines = wrap(opts.text, 26, 5);
  const lineHeight = 80;
  const textStartY = 450 - (lines.length * lineHeight) / 2;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <!-- Top label -->
    <line x1="80" y1="115" x2="130" y2="115" stroke="${ACCENT}" stroke-width="3" />
    <text x="146" y="123" font-family="-apple-system,system-ui,sans-serif" font-size="20" font-weight="800" fill="${ACCENT}" letter-spacing="6">${esc(opts.destination ? `FROM ${opts.destination.toUpperCase()}` : "DISCOVER NEPAL")}</text>
    
    <!-- Big quote mark -->
    <text x="80" y="280" font-family="Georgia,serif" font-size="220" font-weight="900" fill="${ACCENT}" opacity="0.9">&#x201C;</text>
    
    <!-- Quote text lines -->
    ${lines.map((line, i) => 
      `<text x="80" y="${textStartY + i * lineHeight}" font-family="-apple-system,system-ui,sans-serif" font-size="68" font-weight="700" fill="#ffffff" letter-spacing="-1.5">${esc(line)}</text>`
    ).join("")}
    
    <!-- Bottom: attribution + province + brand -->
    <line x1="80" y1="920" x2="1000" y2="920" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    ${opts.subtitle ? `<text x="80" y="960" font-family="-apple-system,system-ui,sans-serif" font-size="26" font-style="italic" fill="rgba(255,255,255,0.7)">— ${esc(opts.subtitle)}</text>` : ""}
    ${opts.province ? `<text x="80" y="995" font-family="-apple-system,system-ui,sans-serif" font-size="22" fill="rgba(255,255,255,0.45)" letter-spacing="1">${esc(opts.province)}, Nepal</text>` : ""}
    ${brandBadgeSvg(740, 990)}
  </svg>`;
}

function buildStatSvg(opts: { text: string; subtitle: string; destination: string; province: string }): string {
  const labelLines = opts.subtitle ? wrap(opts.subtitle, 32, 2) : [];
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <!-- Top -->
    <circle cx="100" cy="115" r="9" stroke="${ACCENT}" stroke-width="3" fill="none" />
    <text x="125" y="123" font-family="-apple-system,system-ui,sans-serif" font-size="22" font-weight="800" fill="${ACCENT}" letter-spacing="6">${esc((opts.destination || "BY THE NUMBERS").toUpperCase())}</text>
    
    <!-- Big stat -->
    <text x="80" y="560" font-family="-apple-system,system-ui,sans-serif" font-size="240" font-weight="900" fill="#ffffff" letter-spacing="-12">${esc(opts.text)}</text>
    
    <!-- Label -->
    ${labelLines.map((line, i) => 
      `<text x="80" y="${640 + i * 50}" font-family="-apple-system,system-ui,sans-serif" font-size="42" font-weight="500" fill="rgba(255,255,255,0.78)">${esc(line)}</text>`
    ).join("")}
    
    <!-- Bottom -->
    <line x1="80" y1="920" x2="1000" y2="920" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    ${opts.province ? `<text x="80" y="970" font-family="-apple-system,system-ui,sans-serif" font-size="22" fill="rgba(255,255,255,0.45)" letter-spacing="1">${esc(opts.province)}, Nepal</text>` : ""}
    ${brandBadgeSvg(740, 990)}
  </svg>`;
}

function buildFactSvg(opts: { text: string; destination: string; province: string }): string {
  const lines = wrap(opts.text, 30, 6);
  const textStartY = 400 - (lines.length * 65) / 2;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${gradientDefs()}
    <rect width="${W}" height="${H}" fill="url(#overlay)" />
    <rect width="${W}" height="220" fill="url(#topFade)" />
    
    <!-- Pill badge -->
    <rect x="80" y="90" width="320" height="60" rx="30" fill="rgba(16,185,129,0.12)" stroke="${ACCENT}" stroke-width="2" />
    <text x="108" y="132" font-family="-apple-system,system-ui,sans-serif" font-size="36" font-weight="900" fill="${ACCENT}">?</text>
    <text x="148" y="128" font-family="-apple-system,system-ui,sans-serif" font-size="22" font-weight="800" fill="${ACCENT}" letter-spacing="4">DID YOU KNOW</text>
    
    <!-- Fact text -->
    ${lines.map((line, i) => 
      `<text x="80" y="${textStartY + i * 65}" font-family="-apple-system,system-ui,sans-serif" font-size="56" font-weight="600" fill="#ffffff" letter-spacing="-0.5">${esc(line)}</text>`
    ).join("")}
    
    <!-- Bottom -->
    <line x1="80" y1="920" x2="1000" y2="920" stroke="rgba(255,255,255,0.18)" stroke-width="1" />
    ${opts.destination ? `<text x="80" y="965" font-family="-apple-system,system-ui,sans-serif" font-size="36" font-weight="700" fill="#ffffff">${esc(opts.destination)}</text>` : ""}
    ${opts.province ? `<text x="80" y="1000" font-family="-apple-system,system-ui,sans-serif" font-size="22" fill="rgba(255,255,255,0.45)">${esc(opts.province)}, Nepal</text>` : ""}
    ${brandBadgeSvg(740, 990)}
  </svg>`;
}

function buildAlertSvg(opts: { text: string; destination: string; province: string }): string {
  const lines = wrap(opts.text, 24, 5);
  const textStartY = 460 - (lines.length * 75) / 2;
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
    
    <!-- Hidden Gem badge -->
    <rect x="80" y="90" width="380" height="68" rx="34" fill="url(#gemBadge)" />
    <text x="110" y="138" font-family="-apple-system,system-ui,sans-serif" font-size="36" fill="${BG}">💎</text>
    <text x="160" y="132" font-family="-apple-system,system-ui,sans-serif" font-size="24" font-weight="900" fill="${BG}" letter-spacing="5">HIDDEN GEM</text>
    
    <!-- Message -->
    ${lines.map((line, i) => 
      `<text x="80" y="${textStartY + i * 75}" font-family="-apple-system,system-ui,sans-serif" font-size="72" font-weight="700" fill="#ffffff" letter-spacing="-1.5">${esc(line)}</text>`
    ).join("")}
    
    <!-- Bottom with thick accent line -->
    <line x1="80" y1="900" x2="1000" y2="900" stroke="${ACCENT}" stroke-width="3" />
    ${opts.destination ? `<text x="80" y="965" font-family="-apple-system,system-ui,sans-serif" font-size="40" font-weight="800" fill="#ffffff" letter-spacing="-1">${esc(opts.destination)}</text>` : ""}
    ${opts.province ? `<text x="80" y="1005" font-family="-apple-system,system-ui,sans-serif" font-size="22" fill="rgba(255,255,255,0.5)">${esc(opts.province)}, Nepal</text>` : ""}
    ${brandBadgeSvg(740, 995)}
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
    // Build the SVG overlay
    let svg: string;
    if (type === "stat") svg = buildStatSvg({ text, subtitle, destination, province });
    else if (type === "fact") svg = buildFactSvg({ text, destination, province });
    else if (type === "alert") svg = buildAlertSvg({ text, destination, province });
    else svg = buildQuoteSvg({ text, subtitle, destination, province });

    let base: sharp.Sharp;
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

    const composited = await base
      .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();

    return new Response(composited, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e: any) {
    return new Response(`Failed: ${e.message}`, { status: 500 });
  }
}
