import { Resend } from "resend";

interface InquiryEmailData {
  inquiryId: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  inquiryType: string;
  adventureName?: string;
  travelers?: number;
  preferredDate?: string;
  createdAt: string;
}

export async function sendInquiryNotification(data: InquiryEmailData) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY not set, skipping notification");
    return { skipped: true };
  }

  const to = process.env.INQUIRY_NOTIFICATION_EMAIL ?? "rejalanop1998@gmail.com";
  const adminLink = `https://hideoutnepal.com/admin/inquiries`;

  const subject = `🔔 New ${data.inquiryType === "itinerary" ? "itinerary" : data.adventureName ? "adventure" : "inquiry"} lead from ${data.name}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff;">
      <div style="border-left: 4px solid #d97706; padding-left: 16px; margin-bottom: 24px;">
        <h1 style="color: #1a1a1a; margin: 0 0 4px 0; font-size: 22px;">New ${data.inquiryType} inquiry</h1>
        <p style="color: #888; margin: 0; font-size: 13px;">${new Date(data.createdAt).toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
        <tr><td style="padding: 8px 0; color: #666; font-size: 13px; width: 110px;">Name</td><td style="padding: 8px 0; color: #1a1a1a; font-weight: 500;">${escapeHtml(data.name)}</td></tr>
        <tr><td style="padding: 8px 0; color: #666; font-size: 13px;">Email</td><td style="padding: 8px 0;"><a href="mailto:${escapeHtml(data.email)}" style="color: #d97706;">${escapeHtml(data.email)}</a></td></tr>
        ${data.phone ? `<tr><td style="padding: 8px 0; color: #666; font-size: 13px;">Phone</td><td style="padding: 8px 0;"><a href="tel:${escapeHtml(data.phone)}" style="color: #d97706;">${escapeHtml(data.phone)}</a></td></tr>` : ""}
        ${data.adventureName ? `<tr><td style="padding: 8px 0; color: #666; font-size: 13px;">Interested in</td><td style="padding: 8px 0; color: #1a1a1a; font-weight: 500;">${escapeHtml(data.adventureName)}</td></tr>` : ""}
        ${data.travelers ? `<tr><td style="padding: 8px 0; color: #666; font-size: 13px;">Travelers</td><td style="padding: 8px 0; color: #1a1a1a;">${data.travelers}</td></tr>` : ""}
        ${data.preferredDate ? `<tr><td style="padding: 8px 0; color: #666; font-size: 13px;">Preferred date</td><td style="padding: 8px 0; color: #1a1a1a;">${escapeHtml(data.preferredDate)}</td></tr>` : ""}
      </table>

      ${data.message ? `
      <div style="background: #f7f7f5; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <p style="margin: 0 0 4px 0; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;">Message</p>
        <p style="margin: 0; color: #1a1a1a; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
      </div>
      ` : ""}

      <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e5e5;">
        <a href="${adminLink}" style="display: inline-block; background: #d97706; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">View in admin →</a>
        <p style="margin: 16px 0 0 0; color: #aaa; font-size: 11px;">Hideout Nepal · Inquiry ID: ${data.inquiryId}</p>
      </div>
    </div>
  `;

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: "Hideout Nepal <hello@hideoutnepal.com>",
      to,
      replyTo: data.email,
      subject,
      html,
    });
    if (result.error) {
      console.error("[Email] Resend error:", result.error);
      return { error: result.error };
    }
    return { success: true, id: result.data?.id };
  } catch (err: any) {
    console.error("[Email] Send failed:", err.message);
    return { error: err.message };
  }
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]!));
}
