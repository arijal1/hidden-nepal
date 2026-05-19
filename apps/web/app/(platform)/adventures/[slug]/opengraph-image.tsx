import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const alt = "Adventure — Hideout Nepal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: adv } = await supabase.from("adventures").select("*").eq("slug", slug).single();

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(135deg, #1a1a1a 0%, #2a1810 50%, #3a2418 100%)", color: "white", fontFamily: "system-ui, sans-serif", position: "relative" }}>
        {adv?.cover_image_url && (
          <>
            <img src={adv.cover_image_url} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.4 }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.4) 100%)" }} />
          </>
        )}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, width: "100%", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 8, height: 32, background: "#d97706" }} />
            <span style={{ fontSize: 18, letterSpacing: 3, color: "#d97706", textTransform: "uppercase", fontFamily: "monospace" }}>
              {adv?.type ?? "Adventure"} {adv?.difficulty ? `· ${adv.difficulty}` : ""}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <h1 style={{ fontSize: 88, fontWeight: 700, margin: 0, lineHeight: 1, letterSpacing: -1, maxWidth: 1000 }}>
              {adv?.name ?? "Adventures in Nepal"}
            </h1>
            {adv?.tagline && <p style={{ fontSize: 28, color: "rgba(255,255,255,0.85)", margin: 0, maxWidth: 900, lineHeight: 1.3, fontStyle: "italic" }}>{adv.tagline}</p>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 18, color: "rgba(255,255,255,0.5)", fontFamily: "monospace", letterSpacing: 2, textTransform: "uppercase" }}>Hideout Nepal</span>
              <span style={{ fontSize: 16, color: "rgba(255,255,255,0.35)", fontFamily: "monospace" }}>hideoutnepal.com</span>
            </div>
            {adv?.price_from && <span style={{ fontSize: 28, color: "#d97706", fontFamily: "monospace", fontWeight: 600 }}>From ${adv.price_from}</span>}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
