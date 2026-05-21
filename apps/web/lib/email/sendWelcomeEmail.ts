import { Resend } from "resend";

export async function sendWelcomeEmail(opts: {
  email: string;
  name?: string;
  unsubscribeToken: string;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Welcome email] RESEND_API_KEY not set");
    return { skipped: true };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const unsubUrl = `https://hideoutnepal.com/unsubscribe?token=${opts.unsubscribeToken}`;
  const greeting = opts.name ? `Hi ${opts.name},` : "Hi there,";

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff; color: #1a1a1a;">
    <div style="border-left: 4px solid #d97706; padding-left: 16px; margin-bottom: 24px;">
      <h1 style="color: #1a1a1a; margin: 0 0 4px 0; font-size: 24px;">Welcome to Hideout Nepal</h1>
      <p style="color: #888; margin: 0; font-size: 13px;">The Nepal you didn't know</p>
    </div>

    <p style="font-size: 16px; line-height: 1.6;">${greeting}</p>

    <p style="font-size: 16px; line-height: 1.6;">
      Thanks for joining us. We're building Hideout Nepal as the kind of travel resource we wished existed when planning our own trips — curated, honest, no clickbait, no "must-see" lists.
    </p>

    <p style="font-size: 16px; line-height: 1.6;">
      Here's what to expect from us:
    </p>

    <ul style="font-size: 15px; line-height: 1.8; color: #444;">
      <li>One featured destination, trek, or festival per week — never daily spam</li>
      <li>Practical updates (visa changes, trail closures, seasonal tips)</li>
      <li>The occasional under-the-radar place that doesn't yet have a Lonely Planet page</li>
    </ul>

    <div style="background: #f7f7f5; border-radius: 8px; padding: 16px; margin: 24px 0;">
      <p style="margin: 0 0 8px 0; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;">Start exploring</p>
      <p style="margin: 0 0 12px 0; font-size: 14px;">
        <a href="https://hideoutnepal.com/destinations" style="color: #d97706; text-decoration: none;">Browse destinations →</a><br />
        <a href="https://hideoutnepal.com/festivals" style="color: #d97706; text-decoration: none;">See the festival calendar →</a><br />
        <a href="https://hideoutnepal.com/plan/budget" style="color: #d97706; text-decoration: none;">Calculate your trip budget →</a>
      </p>
    </div>

    <p style="font-size: 14px; line-height: 1.6; color: #666;">
      Got a question or want to share a hidden place? Just reply to this email — it goes straight to a human.
    </p>

    <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 11px; color: #aaa; line-height: 1.6;">
      <p style="margin: 0 0 4px 0;">Hideout Nepal · hideoutnepal.com</p>
      <p style="margin: 0;">
        Not interested anymore? <a href="${unsubUrl}" style="color: #aaa; text-decoration: underline;">Unsubscribe</a> with one click.
      </p>
    </div>
  </div>
  `;

  try {
    const result = await resend.emails.send({
      from: "Hideout Nepal <hello@hideoutnepal.com>",
      to: opts.email,
      subject: "Welcome to Hideout Nepal 🇳🇵",
      html,
      headers: {
        "List-Unsubscribe": `<${unsubUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    return { sent: true, id: result.data?.id };
  } catch (e: any) {
    console.error("[Welcome email]", e.message);
    return { sent: false, error: e.message };
  }
}
