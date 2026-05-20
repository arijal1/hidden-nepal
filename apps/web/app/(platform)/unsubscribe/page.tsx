import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Unsubscribe — Hideout Nepal",
  robots: { index: false, follow: false },
};

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  let status: "success" | "invalid" | "error" = "invalid";

  if (token) {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("subscribers")
      .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
      .eq("unsubscribe_token", token)
      .select("email")
      .maybeSingle();

    if (error) status = "error";
    else if (data) status = "success";
  }

  return (
    <div className="min-h-screen bg-base-950 flex items-center justify-center px-5">
      <div className="max-w-md w-full bg-base-900 border border-white/[0.08] rounded-2xl p-8 text-center">
        {status === "success" && (
          <>
            <div className="text-5xl mb-4">👋</div>
            <h1 className="text-white font-display text-2xl mb-3">You're unsubscribed</h1>
            <p className="text-white/65 text-sm leading-relaxed mb-5">
              No more emails from us. Sorry to see you go — if you change your mind, you can subscribe again anytime.
            </p>
            <a href="/" className="text-brand-400 hover:text-brand-300 text-sm font-mono">← Back to Hideout Nepal</a>
          </>
        )}
        {status === "invalid" && (
          <>
            <h1 className="text-white font-display text-2xl mb-3">Invalid link</h1>
            <p className="text-white/65 text-sm leading-relaxed mb-5">
              This unsubscribe link is missing or invalid. If you want to opt out, reply to any of our emails or contact us.
            </p>
            <a href="/about" className="text-brand-400 hover:text-brand-300 text-sm font-mono">Contact us →</a>
          </>
        )}
        {status === "error" && (
          <>
            <h1 className="text-white font-display text-2xl mb-3">Something went wrong</h1>
            <p className="text-white/65 text-sm leading-relaxed mb-5">
              We couldn't process your unsubscribe right now. Please try again or contact us.
            </p>
            <a href="/about" className="text-brand-400 hover:text-brand-300 text-sm font-mono">Contact us →</a>
          </>
        )}
      </div>
    </div>
  );
}
