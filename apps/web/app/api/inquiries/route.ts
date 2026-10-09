import { NextRequest } from "next/server";
import { createInquiry } from "@/lib/supabase/queries/adventures";
import { createAdminClient } from "@/lib/supabase/server";
import { sendInquiryNotification } from "@/lib/email/sendInquiryNotification";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "inquiries", 5, 3600000);
  if (limited) return limited;
  try {
    const body = await req.json();
    if (!body.name || !body.email || !body.inquiryType) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      return Response.json({ error: "Invalid email" }, { status: 400 });
    }
    if (body.website) {
      return Response.json({ success: true }, { status: 200 });
    }

    const inquiry = await createInquiry({
      adventureId: body.adventureId,
      destinationId: body.destinationId,
      inquiryType: body.inquiryType,
      name: body.name,
      email: body.email,
      phone: body.phone,
      whatsapp: body.whatsapp,
      country: body.country,
      preferredDate: body.preferredDate,
      flexibleDates: body.flexibleDates,
      groupSize: body.groupSize,
      budgetUsd: body.budgetUsd,
      durationDays: body.durationDays,
      message: body.message,
      source: "web",
      userAgent: req.headers.get("user-agent") ?? undefined,
      utmSource: body.utmSource,
      utmCampaign: body.utmCampaign,
    });

    // Send email notification (awaited — Vercel serverless kills fire-and-forget)
    try {
      let adventureName: string | undefined;
      if (body.adventureId) {
        const supabase = createAdminClient();
        const { data: adv } = await supabase.from("adventures").select("name").eq("id", body.adventureId).maybeSingle();
        adventureName = adv?.name;
      }
      const emailResult = await sendInquiryNotification({
        inquiryId: inquiry.id,
        name: body.name,
        email: body.email,
        phone: body.phone,
        message: body.message,
        inquiryType: body.inquiryType,
        adventureName,
        travelers: body.groupSize,
        preferredDate: body.preferredDate,
        createdAt: new Date().toISOString(),
      });
      console.log("[Inquiry email]", JSON.stringify(emailResult));
    } catch (e: any) {
      console.error("[Inquiry email error]", e.message);
    }

    return Response.json({ success: true, id: inquiry.id });
  } catch (err: any) {
    console.error("[/api/inquiries]", err);
    return Response.json({ error: err.message ?? "Server error" }, { status: 500 });
  }
}
