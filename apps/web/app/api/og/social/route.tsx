import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

const BG = "#0a0f17";
const ACCENT = "#10b981";

const SIZE = { width: 1080, height: 1080 };

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "quote";
  const text = url.searchParams.get("text") ?? "Nepal beyond the postcard.";
  const subtitle = url.searchParams.get("subtitle") ?? "";
  const destination = url.searchParams.get("destination") ?? "";
  const province = url.searchParams.get("province") ?? "";
  const imageUrl = url.searchParams.get("image") ?? "";

  // Proxy image through our own resizer so it's guaranteed JPEG + sized properly
  const proxiedImage = imageUrl 
    ? `https://hideoutnepal.com/api/image-proxy?url=${encodeURIComponent(imageUrl)}&w=1080&h=1080`
    : "";

  const props = { text, subtitle, destination, province, image: proxiedImage };

  try {
    return new ImageResponse(
      (
        <div
          style={{
            width: SIZE.width,
            height: SIZE.height,
            display: "flex",
            position: "relative",
            backgroundColor: BG,
            fontFamily: "system-ui",
          }}
        >
          {/* Photo background */}
          {proxiedImage && (
            <img
              src={proxiedImage}
              alt=""
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          )}
          {/* Dark gradient overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              backgroundImage: "linear-gradient(180deg, rgba(10,15,23,0.55) 0%, rgba(10,15,23,0.5) 30%, rgba(10,15,23,0.78) 65%, rgba(10,15,23,0.97) 100%)",
            }}
          />
          {/* Content */}
          <div
            style={{
              position: "relative",
              zIndex: 1,
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              padding: 80,
              justifyContent: "space-between",
            }}
          >
            {/* Top label */}
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 50, height: 3, backgroundColor: ACCENT }} />
              <div
                style={{
                  fontSize: 22,
                  color: ACCENT,
                  letterSpacing: "0.3em",
                  textTransform: "uppercase",
                  fontWeight: 800,
                }}
              >
                {type === "alert" ? "💎 Hidden Gem" : type === "fact" ? "? Did You Know" : type === "stat" ? "By the Numbers" : (destination ? `from ${destination}` : "Discover Nepal")}
              </div>
            </div>

            {/* Main text */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                justifyContent: "center",
              }}
            >
              {type === "quote" && (
                <div
                  style={{
                    fontSize: 220,
                    color: ACCENT,
                    lineHeight: 0.6,
                    fontWeight: 900,
                    marginBottom: 30,
                    height: 100,
                  }}
                >
                  &ldquo;
                </div>
              )}
              <div
                style={{
                  fontSize: type === "stat" ? 240 : 72,
                  color: "#ffffff",
                  lineHeight: type === "stat" ? 0.95 : 1.15,
                  fontWeight: type === "stat" ? 900 : 700,
                  letterSpacing: type === "stat" ? "-0.05em" : "-0.025em",
                }}
              >
                {text}
              </div>
              {subtitle && (
                <div
                  style={{
                    fontSize: type === "stat" ? 42 : 26,
                    color: "rgba(255,255,255,0.7)",
                    marginTop: 30,
                    fontWeight: 500,
                  }}
                >
                  {type === "quote" ? `— ${subtitle}` : subtitle}
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                borderTop: "1px solid rgba(255,255,255,0.15)",
                paddingTop: 26,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                {destination && (
                  <div style={{ fontSize: 36, color: "#ffffff", fontWeight: 700 }}>
                    {destination}
                  </div>
                )}
                {province && (
                  <div style={{ fontSize: 22, color: "rgba(255,255,255,0.5)", marginTop: 4 }}>
                    {province}, Nepal
                  </div>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 10,
                    height: 10,
                    backgroundColor: ACCENT,
                    borderRadius: 10,
                  }}
                />
                <div
                  style={{
                    fontSize: 22,
                    color: "#ffffff",
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                  }}
                >
                  hideout nepal
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
      SIZE
    );
  } catch (e: any) {
    return new Response(`Failed: ${e.message}`, { status: 500 });
  }
}
