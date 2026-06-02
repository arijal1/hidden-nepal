import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const image = url.searchParams.get("image") ?? "";
  
  return new ImageResponse(
    (
      <div style={{ width: 1080, height: 1080, display: "flex", backgroundColor: "red" }}>
        {image && (
          <img src={image} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
        )}
      </div>
    ),
    { width: 1080, height: 1080 }
  );
}
