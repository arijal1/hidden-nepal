import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

// Brand palette
const BG = "#0a0f17";
const ACCENT = "#10b981"; // emerald-500 (brand)
const TEXT_PRIMARY = "#ffffff";
const TEXT_SECONDARY = "rgba(255,255,255,0.55)";
const TEXT_TERTIARY = "rgba(255,255,255,0.35)";

const SIZE = { width: 1080, height: 1080 };

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "quote";
  const text = url.searchParams.get("text") ?? "Nepal beyond the postcard.";
  const subtitle = url.searchParams.get("subtitle") ?? "";
  const destination = url.searchParams.get("destination") ?? "";
  const province = url.searchParams.get("province") ?? "";

  try {
    let element: any;

    if (type === "stat") {
      element = StatCard({ stat: text, label: subtitle, destination, province });
    } else if (type === "fact") {
      element = FactCard({ fact: text, destination, province });
    } else if (type === "alert") {
      element = AlertCard({ message: text, destination, province });
    } else {
      // Default: quote
      element = QuoteCard({ quote: text, attribution: subtitle, destination, province });
    }

    return new ImageResponse(element, SIZE);
  } catch (e: any) {
    return new Response(`Image generation failed: ${e.message}`, { status: 500 });
  }
}

// ─── QUOTE CARD ────────────────────────────────────────
function QuoteCard({ quote, attribution, destination, province }: any) {
  return {
    type: "div",
    props: {
      style: {
        width: SIZE.width,
        height: SIZE.height,
        background: BG,
        display: "flex",
        flexDirection: "column",
        padding: "80px 70px",
        fontFamily: "system-ui, sans-serif",
        position: "relative",
      },
      children: [
        // Top accent bar
        { type: "div", props: { style: { width: 60, height: 4, background: ACCENT, marginBottom: 40 } } },
        // Big quote mark
        { type: "div", props: {
          style: { fontSize: 200, color: ACCENT, lineHeight: 0.6, fontWeight: 900, height: 90 },
          children: "\u201C",
        }},
        // The quote text
        { type: "div", props: {
          style: {
            fontSize: 70,
            color: TEXT_PRIMARY,
            lineHeight: 1.15,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            marginTop: 30,
            flex: 1,
          },
          children: quote,
        }},
        // Attribution + branding footer
        { type: "div", props: {
          style: { display: "flex", flexDirection: "column", marginTop: 40 },
          children: [
            attribution && { type: "div", props: {
              style: { fontSize: 28, color: TEXT_SECONDARY, marginBottom: 16 },
              children: `— ${attribution}`,
            }},
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 24 },
              children: [
                { type: "div", props: {
                  style: { display: "flex", flexDirection: "column" },
                  children: [
                    destination && { type: "div", props: {
                      style: { fontSize: 32, color: TEXT_PRIMARY, fontWeight: 600 },
                      children: destination,
                    }},
                    province && { type: "div", props: {
                      style: { fontSize: 22, color: TEXT_TERTIARY, marginTop: 4 },
                      children: `${province}, Nepal`,
                    }},
                  ].filter(Boolean),
                }},
                { type: "div", props: {
                  style: { display: "flex", alignItems: "center", gap: 8 },
                  children: [
                    { type: "div", props: { style: { width: 8, height: 8, background: ACCENT, borderRadius: 4 } } },
                    { type: "div", props: {
                      style: { fontSize: 20, color: TEXT_SECONDARY, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 },
                      children: "hideout nepal",
                    }},
                  ],
                }},
              ],
            }},
          ].filter(Boolean),
        }},
      ],
    },
  };
}

// ─── STAT CARD ─────────────────────────────────────────
function StatCard({ stat, label, destination, province }: any) {
  return {
    type: "div",
    props: {
      style: {
        width: SIZE.width,
        height: SIZE.height,
        background: BG,
        display: "flex",
        flexDirection: "column",
        padding: "80px 70px",
        fontFamily: "system-ui, sans-serif",
        position: "relative",
      },
      children: [
        // Top label
        { type: "div", props: {
          style: { fontSize: 24, color: ACCENT, letterSpacing: "0.2em", textTransform: "uppercase", fontWeight: 700, marginBottom: 50 },
          children: destination || "Did you know?",
        }},
        // Big stat
        { type: "div", props: {
          style: { fontSize: 220, color: TEXT_PRIMARY, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.04em", flex: 1, display: "flex", alignItems: "center" },
          children: stat,
        }},
        // Description label
        label && { type: "div", props: {
          style: { fontSize: 44, color: TEXT_SECONDARY, lineHeight: 1.3, fontWeight: 500, marginTop: 30 },
          children: label,
        }},
        // Footer
        { type: "div", props: {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 24, marginTop: 40 },
          children: [
            province && { type: "div", props: {
              style: { fontSize: 22, color: TEXT_TERTIARY },
              children: `${province}, Nepal`,
            }},
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", gap: 8 },
              children: [
                { type: "div", props: { style: { width: 8, height: 8, background: ACCENT, borderRadius: 4 } } },
                { type: "div", props: {
                  style: { fontSize: 20, color: TEXT_SECONDARY, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 },
                  children: "hideout nepal",
                }},
              ],
            }},
          ].filter(Boolean),
        }},
      ].filter(Boolean),
    },
  };
}

// ─── FACT CARD ─────────────────────────────────────────
function FactCard({ fact, destination, province }: any) {
  return {
    type: "div",
    props: {
      style: {
        width: SIZE.width,
        height: SIZE.height,
        background: BG,
        display: "flex",
        flexDirection: "column",
        padding: "80px 70px",
        fontFamily: "system-ui, sans-serif",
      },
      children: [
        { type: "div", props: {
          style: { display: "flex", alignItems: "center", gap: 16, marginBottom: 40 },
          children: [
            { type: "div", props: {
              style: { fontSize: 80, color: ACCENT, lineHeight: 1, fontWeight: 900 },
              children: "?",
            }},
            { type: "div", props: {
              style: { fontSize: 36, color: TEXT_PRIMARY, fontWeight: 700, letterSpacing: "0.02em", textTransform: "uppercase" },
              children: "Did You Know",
            }},
          ],
        }},
        { type: "div", props: {
          style: { fontSize: 56, color: TEXT_PRIMARY, lineHeight: 1.2, fontWeight: 500, flex: 1, letterSpacing: "-0.01em" },
          children: fact,
        }},
        // Footer
        { type: "div", props: {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 24, marginTop: 40 },
          children: [
            destination && { type: "div", props: {
              style: { display: "flex", flexDirection: "column" },
              children: [
                { type: "div", props: {
                  style: { fontSize: 32, color: TEXT_PRIMARY, fontWeight: 600 },
                  children: destination,
                }},
                province && { type: "div", props: {
                  style: { fontSize: 22, color: TEXT_TERTIARY, marginTop: 4 },
                  children: `${province}, Nepal`,
                }},
              ].filter(Boolean),
            }},
            { type: "div", props: {
              style: { display: "flex", alignItems: "center", gap: 8 },
              children: [
                { type: "div", props: { style: { width: 8, height: 8, background: ACCENT, borderRadius: 4 } } },
                { type: "div", props: {
                  style: { fontSize: 20, color: TEXT_SECONDARY, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 },
                  children: "hideout nepal",
                }},
              ],
            }},
          ].filter(Boolean),
        }},
      ],
    },
  };
}

// ─── ALERT CARD (Hidden Gem style) ─────────────────────
function AlertCard({ message, destination, province }: any) {
  return {
    type: "div",
    props: {
      style: {
        width: SIZE.width,
        height: SIZE.height,
        background: `linear-gradient(135deg, ${BG} 0%, #0d1521 100%)`,
        display: "flex",
        flexDirection: "column",
        padding: "80px 70px",
        fontFamily: "system-ui, sans-serif",
      },
      children: [
        { type: "div", props: {
          style: { display: "flex", alignItems: "center", gap: 14, marginBottom: 50 },
          children: [
            { type: "div", props: { style: { fontSize: 56 }, children: "\uD83D\uDC8E" } },
            { type: "div", props: {
              style: { fontSize: 32, color: ACCENT, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase" },
              children: "Hidden Gem",
            }},
          ],
        }},
        { type: "div", props: {
          style: { fontSize: 70, color: TEXT_PRIMARY, lineHeight: 1.2, fontWeight: 600, flex: 1, letterSpacing: "-0.02em" },
          children: message,
        }},
        { type: "div", props: {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `2px solid ${ACCENT}`, paddingTop: 24, marginTop: 40 },
          children: [
            destination && { type: "div", props: {
              style: { display: "flex", flexDirection: "column" },
              children: [
                { type: "div", props: {
                  style: { fontSize: 36, color: TEXT_PRIMARY, fontWeight: 700 },
                  children: destination,
                }},
                province && { type: "div", props: {
                  style: { fontSize: 22, color: TEXT_TERTIARY, marginTop: 4 },
                  children: `${province}, Nepal`,
                }},
              ].filter(Boolean),
            }},
            { type: "div", props: {
              style: { fontSize: 20, color: TEXT_SECONDARY, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 },
              children: "hideoutnepal.com",
            }},
          ].filter(Boolean),
        }},
      ],
    },
  };
}
