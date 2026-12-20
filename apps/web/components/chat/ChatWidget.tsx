"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type Msg = { role: "user" | "assistant"; content: string };

const STORE_KEY = "hn-chat-v1";

const BASE_CHIPS = [
  "Best time to visit Nepal?",
  "Plan me a 7-day trip",
  "Easy treks for beginners",
  "Do I need a visa?",
  "Hidden gems near Pokhara",
  "Which festivals are coming up?",
];

function chipsFor(path: string): string[] {
  if (path.startsWith("/destinations/")) return ["How do I get here?", "Best time to visit?", "What's nearby?", "Is it good for families?"];
  if (path.startsWith("/treks/")) return ["How hard is this trek?", "Permits I need?", "What should I pack?", "Best season?"];
  if (path.startsWith("/adventures/")) return ["Is it safe?", "What should I bring?", "Best time of year?", "How do I book?"];
  if (path.startsWith("/festivals")) return ["When is the next festival?", "Which festival is best for visitors?"];
  return BASE_CHIPS;
}

// Minimal safe renderer: **bold**, [text](/internal-path), line breaks. No raw HTML.
type PlaceLink = { n: string; u: string };
let PLACE_RE: { re: RegExp; map: Map<string, string> } | null = null;
function setPlaces(list: PlaceLink[]) {
  if (!list.length) return;
  const sorted = [...list].sort((a, b) => b.n.length - a.n.length);
  const esc = sorted.map((p) => p.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  PLACE_RE = { re: new RegExp(`(?<![\\w])(${esc.join("|")})(?![\\w])`, "gi"), map: new Map(sorted.map((p) => [p.n.toLowerCase(), p.u])) };
}
// Turn known place names inside plain text into links.
function linkPlaces(text: string, key: string): ReactNode[] {
  if (!PLACE_RE) return [text];
  const out: ReactNode[] = [];
  const re = new RegExp(PLACE_RE.re.source, "gi");
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    const href = PLACE_RE.map.get(m[1].toLowerCase());
    if (!href) continue;
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<Link key={`${key}-p${i++}`} href={href} className="text-brand-400 underline underline-offset-2 hover:text-brand-300">{m[1]}</Link>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.length ? out : [text];
}

function renderInline(line: string, key: number): ReactNode {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\((\/[^)\s]*)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(line))) {
    if (m.index > last) parts.push(...linkPlaces(line.slice(last, m.index), `${key}-a${i++}`));
    if (m[1]) {
      parts.push(
        <Link key={`${key}-${i++}`} href={m[2]} className="text-brand-400 underline underline-offset-2 hover:text-brand-300">
          {m[1]}
        </Link>
      );
    } else {
      parts.push(<strong key={`${key}-${i++}`} className="text-white">{m[3]}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push(...linkPlaces(line.slice(last), `${key}-z`));
  return <span key={key}>{parts}</span>;
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((l, i) => (
        <p key={i} className={l.trim() ? "" : "h-2"}>
          {renderInline(l.replace(/^\s*[-*]\s+/, "• "), i)}
        </p>
      ))}
    </>
  );
}

export function ChatWidget() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open || PLACE_RE) return;
    fetch("/api/chat/links").then((r) => r.json()).then((j) => { setPlaces(j.links ?? []); setMessages((m) => [...m]); }).catch(() => {});
  }, [open]);

  const hide = pathname.startsWith("/admin") || pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE_KEY);
      if (saved) setMessages(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-20)));
    } catch {}
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (hide || !visible) return null;

  async function send(text: string) {
    const content = text.trim().slice(0, 1500);
    if (!content || busy) return;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10), page: pathname }),
        signal: ctrl.signal,
      });
      if (res.status === 429) throw new Error("rate");
      if (!res.ok || !res.body) throw new Error("fail");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        const shown = acc.replace("[[error]]", "");
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: shown }]);
      }
      if (acc.includes("[[error]]") || !acc.trim()) throw new Error("fail");
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        setMessages((m) => (m[m.length - 1]?.content ? m : m.slice(0, -1)));
      } else {
        const msg =
          (e as Error).message === "rate"
            ? "You're sending messages quickly. Give it a minute, or message us on WhatsApp and a person will reply."
            : "Sorry, I couldn't answer that just now. You can message our team on WhatsApp and we'll help directly.";
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: msg }]);
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.content));
  const moreChips = chipsFor(pathname).filter((c) => !asked.has(c)).slice(0, 6);
  const lastIsAnswer = messages.length > 0 && !busy && messages[messages.length - 1].role === "assistant" && !!messages[messages.length - 1].content;
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content;
  const query = input.trim() || lastUser || "";
  const waUrl = buildWhatsAppUrl(
    query
      ? `Hi Hideout Nepal! I have a question from your website: "${query.slice(0, 500)}"`
      : "Hi Hideout Nepal! I'd like more info about traveling in Nepal."
  );

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Hideout Nepal chat"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 pl-4 pr-5 h-14 rounded-full bg-brand-500 hover:bg-brand-400 text-white shadow-2xl transition-all hover:scale-105"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5Z" />
          </svg>
          <span className="text-sm font-medium">Ask us</span>
        </button>
      )}

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Hideout Nepal chat"
          className="fixed z-50 bottom-0 right-0 sm:bottom-5 sm:right-5 w-full sm:w-[400px] h-[85dvh] sm:h-[600px] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col bg-base-900 border border-white/[0.1] sm:rounded-2xl rounded-t-2xl shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-base-950/60">
            <div>
              <p className="text-white text-sm font-medium">Hideout Nepal assistant</p>
              <p className="text-white/70 text-xs">Instant answers from our guides</p>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button onClick={() => setMessages([])} className="text-xs px-2.5 py-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/[0.06]">
                  Menu
                </button>
              )}
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-2.5 py-1.5 rounded-lg border border-emerald-400/30 text-emerald-400 hover:bg-emerald-400/10"
              >
                Message team
              </a>
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="w-8 h-8 rounded-lg text-white/75 hover:text-white hover:bg-white/[0.06]">
                ✕
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="bg-white/[0.05] border border-white/[0.06] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm text-white/80">
                  Namaste! I can help with destinations, treks, festivals, budgets and trip ideas. What would you like to know?
                </div>
                <div className="flex flex-wrap gap-2">
                  {chipsFor(pathname).map((c) => (
                    <button
                      key={c}
                      onClick={() => send(c)}
                      className="text-xs px-3 py-1.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:bg-white/[0.07] transition-colors"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] bg-brand-500 text-white rounded-2xl rounded-br-md px-3.5 py-2.5 text-sm"
                      : "max-w-[90%] bg-white/[0.05] border border-white/[0.06] text-white/80 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm space-y-1 leading-relaxed"
                  }
                >
                  {m.role === "assistant" && !m.content ? (
                    <span className="inline-flex gap-1 py-1" aria-label="Typing">
                      <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce [animation-delay:120ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce [animation-delay:240ms]" />
                    </span>
                  ) : m.role === "assistant" ? (
                    <Rich text={m.content} />
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))}
            {lastIsAnswer && (
              <div className="pt-1 space-y-2">
                <p className="text-[11px] uppercase tracking-wide text-white/65">Anything else?</p>
                <div className="flex flex-wrap gap-2">
                  {moreChips.map((c) => (
                    <button
                      key={c}
                      onClick={() => send(c)}
                      className="text-xs px-3 py-1.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:bg-white/[0.07] transition-colors"
                    >
                      {c}
                    </button>
                  ))}
                  <button
                    onClick={() => setMessages([])}
                    className="text-xs px-3 py-1.5 rounded-full border border-brand-400/40 text-brand-400 hover:bg-brand-400/10 transition-colors"
                  >
                    ← Main menu
                  </button>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-3 mb-2 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 py-2 text-sm text-emerald-300 hover:bg-emerald-400/20"
          >
            Send {query ? "this question" : "a message"} to the Hideout team on WhatsApp
          </a>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-white/[0.08] p-3 flex items-end gap-2 bg-base-950/60"
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              maxLength={1500}
              placeholder="Ask about Nepal…"
              className="flex-1 resize-none bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2 text-sm text-white placeholder:text-white/65 focus:outline-none focus:border-brand-400 max-h-28"
            />
            {busy ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className="h-9 px-3 rounded-xl border border-white/15 text-white/70 text-sm hover:bg-white/[0.06]">
                Stop
              </button>
            ) : (
              <button type="submit" disabled={!input.trim()} className="h-9 px-4 rounded-xl bg-brand-500 hover:bg-brand-400 text-white text-sm font-medium disabled:opacity-40">
                Send
              </button>
            )}
          </form>
          <p className="px-4 pb-2 text-[10px] text-white/65 bg-base-950/60">Answers come from Hideout Nepal guides. Confirm visas, permits and prices before you travel.</p>
        </div>
      )}
    </>
  );
}
