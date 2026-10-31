// Compact, cached snapshot of published site content used to ground the chatbot.
import { createAdminClient } from "@/lib/supabase/server";

let cache: { text: string; at: number } | null = null;
const TTL_MS = 10 * 60 * 1000;

const cut = (s: unknown, n = 90) => String(s ?? "").replace(/\s+/g, " ").slice(0, n);

export async function getKnowledge(): Promise<string> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.text;
  const db = createAdminClient();
  const [dest, treks, adv, fest] = await Promise.all([
    db.from("destinations").select("slug,name,tagline,province,category,best_season").eq("is_published", true).limit(200),
    db.from("treks").select("slug,name,difficulty,duration_days,max_elevation_m,best_season").eq("is_published", true).limit(50),
    db.from("adventures").select("slug,name,province,difficulty,best_season").eq("is_published", true).limit(50),
    db.from("festivals").select("slug,name,tagline").eq("is_published", true).limit(60),
  ]);

  const lines: string[] = [];
  lines.push("DESTINATIONS (/destinations/<slug>):");
  for (const d of dest.data ?? []) lines.push(`- ${d.name} [${d.slug}] ${d.province ?? ""} ${d.category ?? ""} — ${cut(d.tagline)}${d.best_season ? ` | best: ${cut(d.best_season, 40)}` : ""}`);
  lines.push("TREKS (/treks/<slug>):");
  for (const t of treks.data ?? []) lines.push(`- ${t.name} [${t.slug}] ${t.duration_days ?? "?"} days, ${t.difficulty ?? "?"}, max ${t.max_elevation_m ?? "?"} m${t.best_season ? ` | best: ${cut(t.best_season, 40)}` : ""}`);
  lines.push("ADVENTURES (/adventures/<slug>):");
  for (const a of adv.data ?? []) lines.push(`- ${a.name} [${a.slug}] ${a.province ?? ""} ${a.difficulty ?? ""}`);
  lines.push("FESTIVALS (/festivals/<slug>):");
  for (const f of fest.data ?? []) lines.push(`- ${f.name} [${f.slug}] — ${cut(f.tagline, 70)}`);

  const text = lines.join("\n");
  cache = { text, at: Date.now() };
  return text;
}
