import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import crypto from "crypto";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "aff-click", 60, 60000);
  if (limited) return limited;
  try {
    const body = await req.json();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const ipHash = crypto.createHash("sha256").update(ip + "hideoutnepal-salt").digest("hex").slice(0, 16);
    const userAgent = req.headers.get("user-agent") ?? null;
    const country = req.headers.get("x-vercel-ip-country") ?? null;

    const supabase = createAdminClient();
    await supabase.from("affiliate_clicks").insert({
      partner: body.partner,
      content_type: body.contentType,
      content_id: body.contentId ?? null,
      content_slug: body.contentSlug ?? null,
      label: body.label ?? null,
      user_agent: userAgent,
      referrer: req.headers.get("referer") ?? null,
      utm_source: body.utmSource ?? null,
      utm_campaign: body.utmCampaign ?? null,
      ip_hash: ipHash,
      country_code: country,
    });

    return Response.json({ tracked: true });
  } catch (e: any) {
    console.error("[affiliate click]", e.message);
    return Response.json({ tracked: false }, { status: 200 }); // Don't fail user experience
  }
}
