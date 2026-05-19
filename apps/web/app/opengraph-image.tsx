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
          background: "#0a0a0a",
          color: "white",
          fontFamily: "system-ui, sans-serif",
          position: "relative",
        }}
      >
        {/* Background: mountain photo with gradient overlay */}
        <img
          src="https://images.unsplash.com/photo-1605640840605-14ac1855827b?w=1600&q=85"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.45 }}
        />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(0,0,0,0.85) 0%, rgba(42,24,16,0.7) 50%, rgba(20,10,5,0.85) 100%)" }} />

        {/* Prayer flag strip top */}
        <div style={{ display: "flex", height: 8, position: "absolute", top: 0, left: 0, right: 0 }}>
          {["#3b82f6", "#ffffff", "#ef4444", "#22c55e", "#eab308", "#3b82f6", "#ffffff", "#ef4444"].map((c, i) => (
            <div key={i} style={{ flex: 1, background: c }} />
          ))}
        </div>

        {/* Content layer */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "70px 80px", flex: 1, zIndex: 1 }}>
          {/* Top: brand */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 6, height: 36, background: "#d97706" }} />
            <span style={{ fontSize: 22, letterSpacing: 4, color: "#d97706", textTransform: "uppercase", fontFamily: "monospace", fontWeight: 600 }}>Hideout Nepal</span>
          </div>

          {/* Middle: headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            <h1 style={{ fontSize: 108, fontWeight: 700, margin: 0, lineHeight: 0.95, letterSpacing: -2, textShadow: "0 2px 30px rgba(0,0,0,0.5)" }}>
              The Nepal<br />
              <span style={{ fontStyle: "italic", color: "#d97706", fontWeight: 400 }}>you didn't know.</span>
            </h1>
            <p style={{ fontSize: 30, color: "rgba(255,255,255,0.75)", margin: 0, maxWidth: 900, lineHeight: 1.3, fontWeight: 300 }}>
              Curated destinations, expert itineraries, verified local operators.
            </p>
          </div>

          {/* Bottom: meta */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 22, color: "rgba(255,255,255,0.6)", fontFamily: "monospace", letterSpacing: 1 }}>hideoutnepal.com</span>
            <span style={{ fontSize: 18, color: "rgba(255,255,255,0.4)", fontStyle: "italic" }}>From the world's highest peaks to ancient temples</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
