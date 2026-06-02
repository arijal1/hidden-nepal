import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

// Edge runtime removed because we need Node Buffer for image base64 conversion

const BG = "#0a0f17";
const ACCENT = "#10b981";
const TEXT_PRIMARY = "#ffffff";
const TEXT_SECONDARY = "rgba(255,255,255,0.75)";
const TEXT_TERTIARY = "rgba(255,255,255,0.45)";

const SIZE = { width: 1080, height: 1080 };

async function fetchImageAsDataUrl(imageUrl: string): Promise<string> {
  if (!imageUrl) return "";
  try {
    const r = await fetch(imageUrl, { headers: { "User-Agent": "Hideout-Nepal-Bot" } });
    if (!r.ok) return "";
    const buf = await r.arrayBuffer();
    const contentType = r.headers.get("content-type") ?? "image/jpeg";
    const base64 = Buffer.from(buf).toString("base64");
    return `data:${contentType};base64,${base64}`;
  } catch {
    return "";
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "quote";
  const text = url.searchParams.get("text") ?? "Nepal beyond the postcard.";
  const subtitle = url.searchParams.get("subtitle") ?? "";
  const destination = url.searchParams.get("destination") ?? "";
  const province = url.searchParams.get("province") ?? "";
  const imageUrl = url.searchParams.get("image") ?? "";
  const image = imageUrl ? await fetchImageAsDataUrl(imageUrl) : "";

  try {
    let element: any;
    if (type === "stat") {
      element = StatCard({ stat: text, label: subtitle, destination, province, image });
    } else if (type === "fact") {
      element = FactCard({ fact: text, destination, province, image });
    } else if (type === "alert") {
      element = AlertCard({ message: text, destination, province, image });
    } else {
      element = QuoteCard({ quote: text, attribution: subtitle, destination, province, image });
    }
    return new ImageResponse(element, SIZE);
  } catch (e: any) {
    return new Response(`Image generation failed: ${e.message}`, { status: 500 });
  }
}

// Background layer with photo + gradient overlay
function PhotoBackground({ image }: { image?: string }) {
  if (!image) {
    return {
      type: "div",
      props: {
        style: {
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at top right, rgba(16,185,129,0.18) 0%, transparent 50%), radial-gradient(ellipse at bottom left, rgba(20,40,80,0.4) 0%, transparent 60%), ${BG}`,
        },
      },
    };
  }
  return {
    type: "div",
    props: {
      style: { position: "absolute", inset: 0, display: "flex" },
      children: [
        { type: "img", props: { src: image, style: { width: "100%", height: "100%", objectFit: "cover" }, alt: "" } },
        { type: "div", props: {
          style: {
            position: "absolute",
            inset: 0,
background: "linear-gradient(180deg, rgba(10,15,23,0.35) 0%, rgba(10,15,23,0.2) 35%, rgba(10,15,23,0.75) 70%, rgba(10,15,23,0.96) 100%)",
          },
        }},
      ],
    },
  };
}

// Reusable brand badge
function BrandBadge() {
  return {
    type: "div",
    props: {
      style: { display: "flex", alignItems: "center", gap: 10 },
      children: [
        { type: "div", props: { style: { width: 10, height: 10, background: ACCENT, borderRadius: 10, boxShadow: `0 0 12px ${ACCENT}` } } },
        { type: "div", props: {
          style: { fontSize: 22, color: "#ffffff", letterSpacing: "0.15em", textTransform: "uppercase", fontWeight: 700 },
          children: "hideout nepal",
        }},
      ],
    },
  };
}

// ─── QUOTE CARD ────────────────────────────────────────
function QuoteCard({ quote, attribution, destination, province, image }: any) {
  return {
    type: "div",
    props: {
      style: { width: SIZE.width, height: SIZE.height, display: "flex", flexDirection: "column", padding: 80, fontFamily: "system-ui, sans-serif", position: "relative" },
      children: [
        PhotoBackground({ image }),
        // Content layer
        { type: "div", props: {
          style: { display: "flex", flexDirection: "column", height: "100%", position: "relative", zIndex: 1 },
          children: [
            // Top: accent + label
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", gap: 16, marginBottom: 40 },
              children: [
                { type: "div", props: { style: { width: 50, height: 3, background: ACCENT } } },
                { type: "div", props: {
                  style: { fontSize: 18, color: ACCENT, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700 },
                  children: destination ? `from ${destination}` : "discover nepal",
                }},
              ],
            }},
            // Quote mark
            { type: "div", props: {
              style: { fontSize: 240, color: ACCENT, lineHeight: 0.6, fontWeight: 900, height: 110, opacity: 0.9 },
              children: "\u201C",
            }},
            // Quote text
            { type: "div", props: {
              style: { fontSize: 76, color: TEXT_PRIMARY, lineHeight: 1.12, fontWeight: 700, letterSpacing: "-0.025em", marginTop: 32, flex: 1, textShadow: image ? "0 2px 24px rgba(0,0,0,0.5)" : "none" },
              children: quote,
            }},
            // Footer
            { type: "div", props: {
              style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: 50, gap: 20 },
              children: [
                { type: "div", props: {
                  style: { display: "flex", flexDirection: "column", gap: 8 },
                  children: [
                    attribution && { type: "div", props: {
                      style: { fontSize: 26, color: TEXT_SECONDARY, fontWeight: 500, fontStyle: "italic" },
                      children: `— ${attribution}`,
                    }},
                    province && { type: "div", props: {
                      style: { fontSize: 22, color: TEXT_TERTIARY, letterSpacing: "0.05em" },
                      children: `${province}, Nepal`,
                    }},
                  ].filter(Boolean),
                }},
                BrandBadge(),
              ],
            }},
          ],
        }},
      ],
    },
  };
}

// ─── STAT CARD ─────────────────────────────────────────
function StatCard({ stat, label, destination, province, image }: any) {
  return {
    type: "div",
    props: {
      style: { width: SIZE.width, height: SIZE.height, display: "flex", flexDirection: "column", padding: 80, fontFamily: "system-ui, sans-serif", position: "relative" },
      children: [
        PhotoBackground({ image }),
        { type: "div", props: {
          style: { display: "flex", flexDirection: "column", height: "100%", position: "relative", zIndex: 1 },
          children: [
            // Top label
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", gap: 14 },
              children: [
                { type: "div", props: { style: { width: 16, height: 16, border: `3px solid ${ACCENT}`, borderRadius: 16 } } },
                { type: "div", props: {
                  style: { fontSize: 26, color: ACCENT, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 800 },
                  children: destination || "by the numbers",
                }},
              ],
            }},
            // Big stat — centered vertically
            { type: "div", props: {
              style: { flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start" },
              children: [
                { type: "div", props: {
                  style: { fontSize: 280, color: TEXT_PRIMARY, fontWeight: 900, lineHeight: 0.95, letterSpacing: "-0.06em", textShadow: image ? "0 4px 32px rgba(0,0,0,0.6)" : "none" },
                  children: stat,
                }},
                label && { type: "div", props: {
                  style: { fontSize: 44, color: TEXT_SECONDARY, lineHeight: 1.3, fontWeight: 500, marginTop: 24, maxWidth: 900 },
                  children: label,
                }},
              ].filter(Boolean),
            }},
            // Footer
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", justifyContent: "space-between" },
              children: [
                province && { type: "div", props: {
                  style: { fontSize: 24, color: TEXT_TERTIARY, letterSpacing: "0.05em" },
                  children: `${province}, Nepal`,
                }},
                BrandBadge(),
              ].filter(Boolean),
            }},
          ],
        }},
      ],
    },
  };
}

// ─── FACT CARD ─────────────────────────────────────────
function FactCard({ fact, destination, province, image }: any) {
  return {
    type: "div",
    props: {
      style: { width: SIZE.width, height: SIZE.height, display: "flex", flexDirection: "column", padding: 80, fontFamily: "system-ui, sans-serif", position: "relative" },
      children: [
        PhotoBackground({ image }),
        { type: "div", props: {
          style: { display: "flex", flexDirection: "column", height: "100%", position: "relative", zIndex: 1 },
          children: [
            // Header pill
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", gap: 14, padding: "14px 24px", border: `2px solid ${ACCENT}`, borderRadius: 999, alignSelf: "flex-start", background: "rgba(16,185,129,0.08)" },
              children: [
                { type: "div", props: { style: { fontSize: 28, fontWeight: 900, color: ACCENT, lineHeight: 1 }, children: "?" } },
                { type: "div", props: {
                  style: { fontSize: 22, color: ACCENT, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase" },
                  children: "Did You Know",
                }},
              ],
            }},
            // Fact text
            { type: "div", props: {
              style: { fontSize: 64, color: TEXT_PRIMARY, lineHeight: 1.2, fontWeight: 600, flex: 1, letterSpacing: "-0.015em", marginTop: 50, display: "flex", alignItems: "center", textShadow: image ? "0 2px 24px rgba(0,0,0,0.5)" : "none" },
              children: fact,
            }},
            // Footer
            { type: "div", props: {
              style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: 26 },
              children: [
                destination && { type: "div", props: {
                  style: { display: "flex", flexDirection: "column" },
                  children: [
                    { type: "div", props: {
                      style: { fontSize: 36, color: TEXT_PRIMARY, fontWeight: 700, letterSpacing: "-0.01em" },
                      children: destination,
                    }},
                    province && { type: "div", props: {
                      style: { fontSize: 22, color: TEXT_TERTIARY, marginTop: 4 },
                      children: `${province}, Nepal`,
                    }},
                  ].filter(Boolean),
                }},
                BrandBadge(),
              ].filter(Boolean),
            }},
          ],
        }},
      ],
    },
  };
}

// ─── ALERT CARD (Hidden Gem) ───────────────────────────
function AlertCard({ message, destination, province, image }: any) {
  return {
    type: "div",
    props: {
      style: { width: SIZE.width, height: SIZE.height, display: "flex", flexDirection: "column", padding: 80, fontFamily: "system-ui, sans-serif", position: "relative" },
      children: [
        PhotoBackground({ image }),
        { type: "div", props: {
          style: { display: "flex", flexDirection: "column", height: "100%", position: "relative", zIndex: 1 },
          children: [
            // Hidden Gem badge
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", gap: 16, padding: "16px 28px", background: `linear-gradient(90deg, ${ACCENT}, #0891b2)`, borderRadius: 999, alignSelf: "flex-start", boxShadow: `0 8px 32px rgba(16,185,129,0.4)` },
              children: [
                { type: "div", props: { style: { fontSize: 36, lineHeight: 1 }, children: "\uD83D\uDC8E" } },
                { type: "div", props: {
                  style: { fontSize: 26, color: "#0a0f17", fontWeight: 900, letterSpacing: "0.2em", textTransform: "uppercase" },
                  children: "Hidden Gem",
                }},
              ],
            }},
            // Message
            { type: "div", props: {
              style: { fontSize: 78, color: TEXT_PRIMARY, lineHeight: 1.12, fontWeight: 700, flex: 1, letterSpacing: "-0.025em", marginTop: 50, display: "flex", alignItems: "center", textShadow: image ? "0 4px 28px rgba(0,0,0,0.7)" : "none" },
              children: message,
            }},
            // Footer
            { type: "div", props: {
              style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between" },
              children: [
                destination && { type: "div", props: {
                  style: { display: "flex", flexDirection: "column" },
                  children: [
                    { type: "div", props: {
                      style: { fontSize: 42, color: TEXT_PRIMARY, fontWeight: 800, letterSpacing: "-0.02em" },
                      children: destination,
                    }},
                    province && { type: "div", props: {
                      style: { fontSize: 22, color: TEXT_TERTIARY, marginTop: 4 },
                      children: `${province}, Nepal`,
                    }},
                  ].filter(Boolean),
                }},
                BrandBadge(),
              ].filter(Boolean),
            }},
          ],
        }},
      ],
    },
  };
}
