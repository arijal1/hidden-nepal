// app/api/chat/route.ts — instant Hideout Nepal assistant. No AI/LLM calls:
// answers come only from published site data plus fixed links to site pages.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/security/rate-limit";
import { getEntries, type Entry } from "@/lib/chat/knowledge";
import { CONTACT_PHONE_DISPLAY } from "@/lib/contact";

export const runtime = "nodejs";
export const maxDuration = 15;

const Schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(1500) }))
    .min(1)
    .max(12),
  page: z.string().max(200).optional(),
});

const STOP = new Set("a an and are as at be best by can do does for from get go how i in is it me my near of on or the to visit what when where which who why will with you your about any some tell show give find want need there this that please nepal places place trip".split(" "));

const tokens = (q: string) =>
  q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

const stem = (w: string) => w.replace(/(ing|es|s)$/, "");

function score(e: Entry, words: string[]): number {
  const name = e.name.toLowerCase();
  const meta = `${e.province} ${e.category} ${e.difficulty} ${e.tagline}`.toLowerCase();
  const desc = e.description.toLowerCase();
  let n = 0;
  for (const w of words) {
    const k = stem(w);
    if (name.includes(k)) n += 10;
    if (meta.includes(k)) n += 4;
    if (desc.includes(k)) n += 1;
  }
  return n;
}

const firstSentences = (t: string, max = 220) => {
  const clean = t.replace(/[#*_`>[\]]/g, "").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  return (end > 80 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…").trim();
};

const link = (e: Entry) => `[${e.name}](/${e.type}/${e.slug})`;

function describe(e: Entry): string {
  const facts: string[] = [];
  if (e.type === "treks") {
    if (e.days) facts.push(`${e.days} days`);
    if (e.difficulty) facts.push(e.difficulty);
    if (e.elevation) facts.push(`up to ${e.elevation.toLocaleString("en")} m`);
  } else {
    if (e.province) facts.push(e.province);
    if (e.difficulty) facts.push(e.difficulty);
  }
  if (e.season) facts.push(`best: ${e.season}`);
  const intro = e.tagline || firstSentences(e.description, 160);
  return `• ${link(e)}${facts.length ? ` (${facts.join(", ")})` : ""}${intro ? ` — ${intro}` : ""}`;
}

const WA = `Not sure? Message the team on WhatsApp (${CONTACT_PHONE_DISPLAY}).`;

type Intent = { test: RegExp; reply: (entries: Entry[]) => string };

const INTENTS: Intent[] = [
  {
    test: /^\s*(hi+|hello+|hey+|hiya|yo|namaste|namaskar|good\s*(morning|afternoon|evening|day)|greetings|sup|howdy)\b[\s!.,]*$/,
    reply: () => `Namaste! Welcome to Hideout Nepal. I can help you find destinations, treks, adventures and festivals. Pick a topic below or type a place name.`,
  },
  {
    test: /\b(how are you|how r u|how's it going|whats up|what's up)\b/,
    reply: () => `Doing well, thanks for asking! Ready to help you explore Nepal. What are you looking for?`,
  },
  {
    test: /\b(who are you|what are you|your name|are you (a )?(bot|human|real|ai))\b/,
    reply: () => `I'm the Hideout Nepal guide bot. I answer from our destination, trek, adventure and festival pages, and I can pass your question to the team on WhatsApp.`,
  },
  {
    test: /\b(what can you do|help|options|menu|topics)\b/,
    reply: () => `I can help with destinations, treks, adventures, festivals, hidden gems, visa info, budgets, packing and trip planning. Pick a topic below or type a place name like "Pokhara".`,
  },
  {
    test: /\b(thanks|thank you|thx|ty|cheers|appreciate|dhanyabad)\b/,
    reply: () => `You're welcome! Anything else you'd like to explore?`,
  },
  {
    test: /^\s*(bye|goodbye|see you|cya|good night|take care|that'?s all|ok(ay)?|cool|great|nice|awesome)[\s!.,]*$/,
    reply: () => `Great! Enjoy planning your Nepal trip. I'm here if you need anything else.`,
  },
  {
    test: /\b(visa|passport|entry requirement|immigration)\b/,
    reply: () => `Visa rules and fees change, so check the current requirements on our [Visa guide](/visa) and confirm with the Department of Immigration before you travel.\n\n${WA}`,
  },
  {
    test: /\b(budget|cost|costs|price|prices|how much|cheap|expensive|afford)\b/,
    reply: () => `Use the [Budget planner](/plan/budget) to estimate costs for your trip. Prices change, so confirm exact figures before booking.\n\n${WA}`,
  },
  {
    test: /\b(pack|packing|gear|bring|clothes|equipment)\b/,
    reply: () => `Our [Packing list](/plan/packing) covers what to bring. For treks, also read the trek page for season and altitude notes.`,
  },
  {
    test: /\b(safe|safety|altitude|sickness|ams|insurance|emergency|danger|scam)\b/,
    reply: () => `Read the [Safety guide](/safety) for altitude, health and travel tips. In an emergency, contact local emergency services right away.\n\n${WA}`,
  },
  {
    test: /\b(itinerary|plan|planner|days trip|day trip|route)\b/,
    reply: () => `Build a day-by-day route with the [Trip planner](/plan). You can also browse [Destinations](/destinations), [Treks](/treks) and [Adventures](/adventures) to pick stops first.`,
  },
  {
    test: /\b(hidden gem|hidden gems|offbeat|off the beaten|secret|unknown|quiet)\b/,
    reply: () => `See our [Hidden gems](/hidden-gems) for lesser-known places in Nepal.`,
  },
  {
    test: /\b(contact|whatsapp|call|phone|book|booking|human|agent|team|talk)\b/,
    reply: () => `Reach the Hideout Nepal team on WhatsApp at ${CONTACT_PHONE_DISPLAY}. Use the "WhatsApp a human" button above to start a chat with your question included.`,
  },
  {
    test: /\b(guide|guides|blog|article|read)\b/,
    reply: () => `Browse our [Travel guides](/guides) for articles on planning and exploring Nepal.`,
  },
];

function pickType(q: string): Entry["type"] | null {
  if (/\b(trek|treks|trekking|hike|hiking|circuit|base camp)\b/.test(q)) return "treks";
  if (/\b(festival|festivals|celebration|jatra|tihar|dashain|holi)\b/.test(q)) return "festivals";
  if (/\b(adventure|adventures|rafting|paragliding|bungee|safari|zipline|climb|climbing)\b/.test(q)) return "adventures";
  return null;
}

async function answer(question: string, page: string | undefined): Promise<string> {
  const q = question.toLowerCase();
  if (q.length < 45) for (const i of INTENTS.slice(0, 6)) if (i.test.test(q)) return i.reply([]);
  let entries: Entry[] = [];
  try {
    entries = await getEntries();
  } catch {
    /* fall through to link-only answers */
  }

  const words = tokens(question);
  const type = pickType(q);
  const pool = type ? entries.filter((e) => e.type === type) : entries;

  // 1) Direct content match
  const ranked = pool
    .map((e) => ({ e, s: score(e, words) }))
    .filter((x) => x.s >= 4)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.e);

  // 2) Filters: difficulty / season over the pool
  const wantsEasy = /\b(easy|beginner|beginners|simple|short|family|families|kids)\b/.test(q);
  const wantsHard = /\b(hard|difficult|challenging|extreme|expert)\b/.test(q);
  const season = /\b(spring|summer|monsoon|autumn|fall|winter)\b/.exec(q)?.[1];
  const month = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/.exec(q)?.[1];

  const contentHit = ranked.length > 0 && words.length > 0;
  if (!contentHit && (wantsEasy || wantsHard || season || month)) {
    const filtered = pool
      .filter((e) => (type ? true : e.type !== "festivals"))
      .filter((e) => {
        if (wantsEasy) return /easy|moderate|beginner/i.test(e.difficulty) && !/hard|challeng/i.test(e.difficulty);
        if (wantsHard) return /hard|challeng|strenuous/i.test(e.difficulty);
        return true;
      })
      .filter((e) => {
        const key = (season ?? month ?? "").toLowerCase();
        if (!key) return true;
        const text = e.season.toLowerCase();
        const alias: Record<string, string[]> = {
          spring: ["spring", "mar", "apr", "may"],
          autumn: ["autumn", "fall", "sep", "oct", "nov"],
          fall: ["autumn", "fall", "sep", "oct", "nov"],
          winter: ["winter", "dec", "jan", "feb"],
          summer: ["summer", "monsoon", "jun", "jul", "aug"],
          monsoon: ["monsoon", "jun", "jul", "aug"],
        };
        const keys = alias[key] ?? [key, key.slice(0, 3)];
        return keys.some((k) => text.includes(k));
      })
      .slice(0, 4);
    if (filtered.length) {
      const label = wantsEasy ? "Easier options" : wantsHard ? "Challenging options" : "Good picks for that time";
      return `${label} from our guides:\n\n${filtered.map(describe).join("\n")}\n\nSee more: [Destinations](/destinations) · [Treks](/treks) · [Adventures](/adventures)`;
    }
  }

  // 3) Fixed-topic answers (visa, budget, safety, etc.), only when no strong content match
  const strong = ranked.length > 0 && score(ranked[0], words) >= 10;
  if (!strong) {
    for (const i of INTENTS) if (i.test.test(q)) return i.reply(entries);
  }

  // 4) "Best time" questions without a specific place
  if (/\b(best time|when to (go|visit)|season|weather|climate)\b/.test(q) && !strong) {
    return `Timing depends on where you go and what you want to do. Open a [destination](/destinations) or [trek](/treks) page for its best season, or build a plan in the [Trip planner](/plan). Ask me about a specific place, like "best time for Pokhara".`;
  }

  if (ranked.length) {
    const lead = ranked.length === 1 ? "Here's what we have:" : "These match your question:";
    const top = ranked[0];
    const extra = strong && top.description ? `\n\n${firstSentences(top.description, 260)}` : "";
    return `${lead}\n\n${ranked.map(describe).join("\n")}${extra}\n\nNeed more detail? Open the page, or ${WA.charAt(0).toLowerCase()}${WA.slice(1)}`;
  }

  // 5) Fallback: point to browsing, with page context
  const ctx = page?.startsWith("/treks") ? "[Treks](/treks)" : "[Destinations](/destinations)";
  return `I couldn't find that in our guides. Try browsing ${ctx}, [Adventures](/adventures), [Festivals](/festivals) or the [Trip planner](/plan), or ask about a place, trek or festival by name.\n\n${WA}`;
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "chat", 40, 10 * 60 * 1000);
  if (limited) return limited;

  let body: z.infer<typeof Schema>;
  try {
    body = Schema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const last = body.messages[body.messages.length - 1];
  if (last.role !== "user") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  try {
    const text = await answer(last.content, body.page);
    return new Response(text, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch {
    return new Response("\n\n[[error]]", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}
