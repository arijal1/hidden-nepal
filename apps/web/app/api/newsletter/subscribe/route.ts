import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { sendWelcomeEmail } from "@/lib/email/sendWelcomeEmail";
import crypto from "crypto";
import { rateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "newsletter", 5, 3600000);
  if (limited) return limited;
  try {
    const body = await req.json();
    const { email, name, source, website } = body;

    // Honeypot check
    if (website) return Response.json({ success: true }, { status: 200 });

    // Validate
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Invalid email" }, { status: 400 });
    }

    // Hash IP for consent proof
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const ipHash = crypto.createHash("sha256").update(ip + "hideoutnepal-salt").digest("hex").slice(0, 16);

    const supabase = createAdminClient();

    // Check if already exists
    const { data: existing } = await supabase
      .from("subscribers")
      .select("id, status, unsubscribe_token")
      .eq("email", email.toLowerCase().trim())
      .maybeSingle();

    if (existing) {
      if (existing.status === "active") {
        return Response.json({ success: true, message: "Already subscribed" });
      }
      // Reactivate previously unsubscribed
      await supabase.from("subscribers").update({
        status: "active",
        unsubscribed_at: null,
        consent_at: new Date().toISOString(),
      }).eq("id", existing.id);
      await sendWelcomeEmail({ email, name, unsubscribeToken: existing.unsubscribe_token });
      return Response.json({ success: true, message: "Welcome back!" });
    }

    // Insert new subscriber
    const { data: newSub, error } = await supabase
      .from("subscribers")
      .insert({
        email: email.toLowerCase().trim(),
        name: name ?? null,
        source: source ?? "footer",
        ip_hash: ipHash,
      })
      .select("unsubscribe_token")
      .single();

    if (error || !newSub) {
      return Response.json({ error: error?.message ?? "Failed to subscribe" }, { status: 500 });
    }

    // Send welcome email (awaited — Vercel serverless kills async)
    await sendWelcomeEmail({ email, name, unsubscribeToken: newSub.unsubscribe_token });

    return Response.json({ success: true, message: "Subscribed! Check your inbox." });
  } catch (e: any) {
    console.error("[/api/newsletter/subscribe]", e);
    return Response.json({ error: e.message ?? "Server error" }, { status: 500 });
  }
}
