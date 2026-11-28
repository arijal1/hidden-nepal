// Auto-Reels: for each calendar entry inside the look-ahead window, write the script, find licensed photos,
// render an MP4, fact-check, upload to the `reels` bucket and queue social_posts rows (status approved).
// Anything that fails the fact-check or lacks photos is saved as status "draft" with the reason, never posted.
//
// env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY
//      LOOKAHEAD_DAYS (default 8), ONLY_SLUG (optional), DRY_RUN=1 (render + check, don't upload/insert)
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { generateReelScript, type ReelScript } from "../../lib/social/reel-script";
import { searchCommonsPhotos, type CommonsPhoto } from "../../lib/social/commons";
import { factCheck } from "../../lib/social/fact-check";
import { renderReel } from "./render";

type Entry = { date: string; slug: string; pillar: any; slot: "M" | "E"; tiktok?: boolean; when?: string };
const whenOf = (e: Entry) => new Date(e.when ?? `${e.date}T${SLOT_TIME[e.slot]}`);
const SITE = "https://hideoutnepal.com";
const UA = "HideoutNepalBot/1.0 (https://hideoutnepal.com)";
const SLOT_TIME = { M: "02:15:00Z", E: "13:45:00Z" } as const;
const TAGS = ["#nepal", "#visitnepal", "#nepaltravel", "#himalaya", "#hideoutnepal"];
const log = (m: string) => { console.log(m); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, m + "\n"); };

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

async function download(url: string, file: string) {
  for (let a = 0; a < 3; a++) {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (r.ok) { writeFileSync(file, Buffer.from(await r.arrayBuffer())); return true; }
    await new Promise((x) => setTimeout(x, 1500 * (a + 1)));
  }
  return false;
}

async function gatherPhotos(script: ReelScript, name: string, dir: string) {
  const used = new Map<string, { file: string; photo: CommonsPhoto }>();
  const perShot: string[] = [];
  const tryPhotos = async (q: string) => {
    const list = await searchCommonsPhotos(q, { limit: 8 }).catch(() => [] as CommonsPhoto[]);
    for (const p of list) {
      if (used.has(p.url)) continue;
      const file = join(dir, `p${used.size}.jpg`);
      if (await download(p.url, file)) { used.set(p.url, { file, photo: p }); return file; }
    }
    return null;
  };
  for (const s of script.shots) {
    const f = (await tryPhotos(s.photoQuery)) ?? (await tryPhotos(name));
    perShot.push(f ?? "");
  }
  const pool = [...used.values()].map((u) => u.file);
  const images = perShot.map((f, i) => f || pool[i % Math.max(pool.length, 1)] || "");
  return { images, credits: [...new Set([...used.values()].map((u) => u.photo.credit))], distinct: used.size };
}

async function hold(e: Entry, dest: { id: string; name: string }, reason: string) {
  if (process.env.DRY_RUN) { log(`- DRY HELD **${dest.name}** (${e.date}): ${reason}`); return; }
  const held = await db.from("social_posts").insert({
    entity_type: "destination", entity_id: dest.id, entity_slug: e.slug, entity_name: dest.name, platform: "instagram",
    title: `Reel: ${dest.name}`, status: "draft", rejection_reason: reason.slice(0, 900), generated_by: "auto-reels",
    scheduled_for: whenOf(e).toISOString(), template: "auto_reel", engagement_data: { kind: "reel", held: true },
  });
  if (held.error) throw new Error(`Could not save held item: ${held.error.message}`);
  log(`- HELD **${dest.name}** (${e.date}): ${reason}`);
}

async function processEntry(e: Entry) {
  const when = whenOf(e);
  const key = when.toISOString();
  const { data: dest } = await db.from("destinations").select("id,name,slug,tagline,description,province,best_season").eq("slug", e.slug).maybeSingle();
  if (!dest) { log(`- SKIP ${e.slug}: destination not found`); return; }

  const { data: existing } = await db.from("social_posts").select("id,status").eq("entity_slug", e.slug).eq("generated_by", "auto-reels").eq("scheduled_for", key);
  if (existing?.some((r) => r.status === "approved" || r.status === "published")) { log(`- ok ${dest.name} (${e.date}): already queued`); return; }
  if (existing?.length && !process.env.DRY_RUN) await db.from("social_posts").delete().in("id", existing.map((r) => r.id)).in("status", ["draft"]);

  const src = { name: dest.name, tagline: dest.tagline, description: dest.description, province: dest.province, bestSeason: Array.isArray(dest.best_season) ? dest.best_season : dest.best_season ? [String(dest.best_season)] : [], slug: e.slug };
  let script: ReelScript | null = null, lastReason = "";
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const s = await generateReelScript(src, e.pillar, false);
      const texts = [s.hook, ...s.shots.map((x) => x.onScreenText), s.cta, s.caption];
      const fc = await factCheck(texts, src);
      if (fc.ok) { script = s; break; }
      lastReason = `Fact-check failed after attempt ${attempt}: ` + [...fc.claims.filter((c) => c.status !== "supported").map((c) => `"${c.claim}" (${c.status})`), ...fc.flaggedTokens.map((t) => `token "${t}"`)].slice(0, 6).join("; ");
    } catch (err) { lastReason = `Script error: ${(err as Error).message}`; }
  }
  if (!script) return hold(e, dest, lastReason);

  const dir = join(process.env.WORK_DIR ?? "/tmp/auto-reels", e.slug);
  mkdirSync(dir, { recursive: true });
  const { images, credits, distinct } = await gatherPhotos(script, dest.name, dir);
  if (distinct < 3 || images.some((i) => !i)) return hold(e, dest, `Only ${distinct} licensed Commons photos found (need 3+)`);

  const shots = script.shots.slice(0, 7).map((s, i) => ({ image: images[i], text: i === 0 ? script!.hook : s.onScreenText, seconds: s.seconds }));
  const out = join(dir, "reel.mp4");
  renderReel(join(dir, "work"), shots, credits, out);
  if (process.env.DRY_RUN) { log(`- DRY ${dest.name}: rendered ${out}, caption: ${script.caption}`); return; }

  const path = `auto/${e.date}-${e.slug}-${Date.now()}.mp4`;
  const up = await db.storage.from("reels").upload(path, readFileSync(out), { contentType: "video/mp4", upsert: false });
  if (up.error) return hold(e, dest, `Upload failed: ${up.error.message}`);
  const videoUrl = db.storage.from("reels").getPublicUrl(path).data.publicUrl;

  const tags = [...new Set([...(script.hashtags ?? []).map((h) => (h.startsWith("#") ? h : `#${h}`)), ...TAGS])].slice(0, 10);
  const caption = `${script.caption.trim()}\n\n${script.cta.trim()}\n\nPhotos: Wikimedia Commons (credits in the last frame)\n\n${tags.join(" ")}`.slice(0, 2200);
  const firstComment = `Plan your trip to ${dest.name}: ${SITE}/destinations/${e.slug}?utm_source=instagram&utm_medium=reel&utm_campaign=organic`;
  const platforms = ["instagram", "facebook", ...(e.tiktok ? ["tiktok"] : [])];
  const rows = platforms.map((platform) => ({
    entity_type: "destination", entity_id: dest.id, entity_slug: e.slug, entity_name: dest.name, platform,
    title: `Reel: ${dest.name}`, caption, hashtags: tags, link_url: `${SITE}/destinations/${e.slug}`, status: "approved", scheduled_for: key,
    generated_by: "auto-reels", image_url: videoUrl, template: "auto_reel",
    engagement_data: { kind: "reel", videoUrl, firstComment, shareToFeed: true, tiktokMode: "inbox", pillar: e.pillar, credits },
  }));
  const ins = await db.from("social_posts").insert(rows);
  if (ins.error) return hold(e, dest, `Insert failed: ${ins.error.message}`);
  log(`- QUEUED **${dest.name}** for ${key} on ${platforms.join(", ")}`);
}

// Free storage: delete rendered videos whose posts are all finished (published/failed/rejected) and older than KEEP_DAYS.
async function cleanup() {
  const keep = Number(process.env.KEEP_DAYS ?? 7);
  const bucket = db.storage.from("reels");
  const { data: live } = await db.from("social_posts").select("image_url,engagement_data,status").in("status", ["approved", "scheduled", "draft"]);
  const inUse = new Set((live ?? []).flatMap((r: any) => [r.image_url, r.engagement_data?.videoUrl].filter(Boolean)));
  const base = bucket.getPublicUrl("").data.publicUrl;
  const walk = async (prefix: string): Promise<{ path: string; created: string }[]> => {
    const { data } = await bucket.list(prefix, { limit: 1000 });
    const out: { path: string; created: string }[] = [];
    for (const f of data ?? []) {
      const path = prefix ? `${prefix}/${f.name}` : f.name;
      if (!f.id) out.push(...(await walk(path)));
      else out.push({ path, created: f.created_at ?? "" });
    }
    return out;
  };
  const old = (await walk("")).filter((f) => f.created && Date.now() - +new Date(f.created) > keep * 86400_000 && ![...inUse].some((u) => String(u).endsWith(f.path)));
  if (!old.length) { log("Cleanup: nothing to delete"); return; }
  if (process.env.DRY_RUN) { log(`Cleanup (dry): would delete ${old.length} file(s)`); return; }
  const res = await bucket.remove(old.map((f) => f.path));
  log(`Cleanup: deleted ${res.data?.length ?? 0} old video(s) from storage${res.error ? " (error: " + res.error.message + ")" : ""}`);
  void base;
}

async function main() {
  const jwt = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  let role = "";
  try { role = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString()).role; } catch {}
  if (role !== "service_role" && !jwt.startsWith("sb_secret_")) {
    log(`## Auto-Reels stopped\nThe SUPABASE_SERVICE_ROLE_KEY GitHub secret is not a service_role key (it looks like "${role || "unknown"}"). Use the service_role / secret key from Supabase → Project Settings → API.`);
    process.exit(1);
  }
  const cal: Entry[] = JSON.parse(readFileSync(new URL("./calendar.json", import.meta.url), "utf8"));
  const days = Number(process.env.LOOKAHEAD_DAYS ?? 8);
  const now = Date.now();
  const todo = cal.filter((e) => {
    const t = +whenOf(e);
    return t > now + 3600_000 && t < now + days * 86400_000 && (!process.env.ONLY_SLUG || e.slug === process.env.ONLY_SLUG);
  });
  await cleanup().catch((e) => log(`Cleanup skipped: ${(e as Error).message}`));
  log(`## Auto-Reels run\n${todo.length} Reel(s) in the next ${days} days`);
  for (const e of todo) {
    try { await processEntry(e); } catch (err) { log(`- ERROR ${e.slug}: ${(err as Error).message}`); }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
