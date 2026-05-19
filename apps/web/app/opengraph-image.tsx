import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Hideout Nepal — Discover Nepal's best-kept secrets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "linear-gradient(135deg, #1a1a1a 0%, #2a1810 50%, #3a2418 100%)",
          color: "white",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 8, height: 40, background: "#d97706" }} />
          <span style={{ fontSize: 22, letterSpacing: 3, color: "#d97706", textTransform: "uppercase", fontFamily: "monospace" }}>Hideout Nepal</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <h1 style={{ fontSize: 90, fontWeight: 700, margin: 0, lineHeight: 1, letterSpacing: -1 }}>
            Nepal's<br />
            <span style={{ fontStyle: "italic", color: "#d97706", fontWeight: 400 }}>best-kept secrets.</span>
          </h1>
          <p style={{ fontSize: 28, color: "rgba(255,255,255,0.6)", margin: 0, maxWidth: 800, lineHeight: 1.3 }}>
            Curated destinations, AI-powered itineraries, verified adventure operators.
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 22, color: "rgba(255,255,255,0.5)", fontFamily: "monospace" }}>hideoutnepal.com</span>
          <span style={{ fontSize: 20, color: "rgba(255,255,255,0.3)" }}>The Nepal we wanted to read about</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
