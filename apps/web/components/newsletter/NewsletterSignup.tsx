"use client";

import { useState } from "react";

type Props = {
  source?: string;
  variant?: "footer" | "inline" | "card";
  title?: string;
  subtitle?: string;
};

export function NewsletterSignup({
  source = "footer",
  variant = "footer",
  title = "Get the best of Nepal in your inbox",
  subtitle = "One thoughtful email a week. Festivals, destinations, practical updates. No spam.",
}: Props) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: name || undefined, source, website }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus("success");
        setMessage(data.message ?? "Subscribed! Check your inbox.");
        setEmail("");
        setName("");
      } else {
        setStatus("error");
        setMessage(data.error ?? "Something went wrong");
      }
    } catch {
      setStatus("error");
      setMessage("Network error — try again");
    }
  }

  if (variant === "footer") {
    return (
      <div>
        {title && <p className="text-white text-sm font-medium mb-2">{title}</p>}
        {subtitle && <p className="text-white/70 text-xs leading-relaxed mb-4">{subtitle}</p>}
        <form onSubmit={onSubmit} className="space-y-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            disabled={status === "loading" || status === "success"}
            className="w-full bg-white/[0.04] border border-white/[0.1] rounded px-3 py-2 text-white text-sm placeholder-white/30 focus:border-brand-500 outline-none disabled:opacity-50"
          />
          <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" />
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className="w-full bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium py-2 rounded transition-all disabled:opacity-50"
          >
            {status === "loading" ? "Subscribing…" : status === "success" ? "✓ Subscribed" : "Subscribe"}
          </button>
        </form>
        {status === "success" && <p className="text-emerald-400 text-xs mt-2">{message}</p>}
        {status === "error" && <p className="text-red-400 text-xs mt-2">{message}</p>}
      </div>
    );
  }

  // Card variant
  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-2xl p-6 md:p-8">
      <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-3">Newsletter</p>
      <h3 className="text-white font-display text-2xl md:text-3xl mb-3 leading-tight">{title}</h3>
      <p className="text-white/65 text-sm md:text-base leading-relaxed mb-5 max-w-xl">{subtitle}</p>
      <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2 max-w-md">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          disabled={status === "loading" || status === "success"}
          className="flex-1 bg-white/[0.04] border border-white/[0.1] rounded-md px-4 py-3 text-white placeholder-white/30 focus:border-brand-500 outline-none disabled:opacity-50"
        />
        <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" />
        <button
          type="submit"
          disabled={status === "loading" || status === "success"}
          className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-6 py-3 rounded-md transition-all disabled:opacity-50 whitespace-nowrap"
        >
          {status === "loading" ? "Subscribing…" : status === "success" ? "✓ Subscribed" : "Subscribe"}
        </button>
      </form>
      {status === "success" && <p className="text-emerald-400 text-sm mt-3">{message}</p>}
      {status === "error" && <p className="text-red-400 text-sm mt-3">{message}</p>}
      <p className="text-white/65 text-[10px] mt-3">No spam. Unsubscribe with one click anytime.</p>
    </div>
  );
}
