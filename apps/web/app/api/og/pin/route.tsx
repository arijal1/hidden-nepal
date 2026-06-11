import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

// Pinterest's preferred ratio is 2:3 — taller pins get more visibility
const SIZE = { width: 1000, height: 1500 };

const BG = "#0a0f17";
const ACCENT = "#F59E0B"; // warm amber to feel editorial

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const title = url.searchParams.get("title") ?? "Hidden Nepal";
  const subtitle = url.searchParams.get("subtitle") ?? "";
  const kicker = url.searchParams.get("kicker") ?? "Hideout Nepal"; // small top tag
  const imageUrl = url.searchParams.get("image") ?? "";

  const proxiedImage = imageUrl
    ? `https://hideoutnepal.com/api/image-proxy?url=${encodeURIComponent(imageUrl)}&w=1000&h=1500`
    : "";

  try {
    return new ImageResponse(
      (
        <div
          style={{
            width: SIZE.width,
            height: SIZE.height,
            display: "flex",
            flexDirection: "column",
            position: "relative",
            backgroundColor: BG,
            fontFamily: "system-ui",
          }}
        >
          {/* Background photo */}
          {proxiedImage && (
            <img
              src={proxiedImage}
              alt=""
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: SIZE.width,
                height: SIZE.height,
                objectFit: "cover",
              }}
            />
          )}

          {/* Top gradient overlay */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 380,
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.25) 60%, rgba(0,0,0,0) 100%)",
              display: "flex",
            }}
          />

          {/* Bottom gradient overlay — heavier, for readability */}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 900,
              background:
                "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 30%, rgba(0,0,0,0.9) 75%, rgba(0,0,0,0.98) 100%)",
              display: "flex",
            }}
          />

          {/* Top kicker */}
          <div
            style={{
              position: "absolute",
              top: 60,
              left: 60,
              right: 60,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <div
              style={{
                width: 40,
                height: 4,
                backgroundColor: ACCENT,
                display: "flex",
              }}
            />
            <div
              style={{
                color: ACCENT,
                fontSize: 22,
                letterSpacing: 6,
                textTransform: "uppercase",
                fontWeight: 700,
                display: "flex",
              }}
            >
              {kicker}
            </div>
          </div>

          {/* Bottom: title + subtitle */}
          <div
            style={{
              position: "absolute",
              bottom: 100,
              left: 60,
              right: 60,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {subtitle && (
              <div
                style={{
                  color: "rgba(255,255,255,0.85)",
                  fontSize: 28,
                  letterSpacing: 4,
                  textTransform: "uppercase",
                  fontWeight: 600,
                  marginBottom: 24,
                  display: "flex",
                }}
              >
                {subtitle}
              </div>
            )}
            <div
              style={{
                color: "white",
                fontSize: 88,
                lineHeight: 1.05,
                fontWeight: 800,
                letterSpacing: -2,
                display: "flex",
                flexWrap: "wrap",
              }}
            >
              {title}
            </div>
          </div>

          {/* Brand mark in corner */}
          <div
            style={{
              position: "absolute",
              bottom: 40,
              left: 60,
              right: 60,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "rgba(255,255,255,0.5)",
              fontSize: 18,
              fontWeight: 500,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            <div style={{ display: "flex" }}>hideoutnepal.com</div>
            <div style={{ display: "flex", color: ACCENT, fontWeight: 700 }}>Save for later ↗</div>
          </div>
        </div>
      ),
      SIZE
    );
  } catch (e) {
    return new Response("Failed to generate pin image", { status: 500 });
  }
}
