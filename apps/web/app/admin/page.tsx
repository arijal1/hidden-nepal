import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { AlertTriangle, ArrowRight, CheckCircle2, Stethoscope, Film, Images, Search, Mail, MousePointerClick, Users, MessageSquarePlus } from "lucide-react";

export const dynamic = "force-dynamic";

async function load() {
  const db = createAdminClient();
  const since7 = new Date(Date.now() - 7 * 864e5).toISOString();
  const head = { count: "exact" as const, head: true };
  const [pub7, failed, queued, drafts, dest, treks, adv, newInq, subs, clicks7, tok, nextPosts, failedRows, dq] = await Promise.all([
    db.from("social_posts").select("id", head).eq("status", "published").gte("published_at", since7),
    db.from("social_posts").select("id", head).eq("status", "failed"),
    db.from("social_posts").select("id", head).eq("status", "approved"),
    db.from("social_posts").select("id", head).eq("status", "draft"),
    db.from("destinations").select("id", head).eq("is_published", true),
    db.from("treks").select("id", head).eq("is_published", true),
    db.from("adventures").select("id", head).eq("is_published", true),
    db.from("inquiries").select("id", head).eq("status", "new"),
    db.from("subscribers").select("id", head),
    db.from("affiliate_clicks").select("id", head).gte("created_at", since7),
    db.from("social_tokens").select("provider,refresh_expires_at,expires_at"),
    db.from("social_posts").select("platform,title,scheduled_for").eq("status", "approved").order("scheduled_for", { ascending: true }).limit(5),
    db.from("social_posts").select("id,platform,title,engagement_data").eq("status", "failed").order("created_at", { ascending: false }).limit(4),
    db.from("destinations").select("id", head).eq("is_published", true).or("cover_image_url.is.null,description.is.null"),
  ]);
  return {
    pub7: pub7.count ?? 0, failed: failed.count ?? 0, queued: queued.count ?? 0, drafts: drafts.count ?? 0,
    dest: dest.count ?? 0, treks: treks.count ?? 0, adv: adv.count ?? 0, newInq: newInq.count ?? 0, subs: subs.count ?? 0, clicks7: clicks7.count ?? 0,
    tokens: tok.data ?? [], next: nextPosts.data ?? [], failedRows: failedRows.data ?? [], dq: dq.count ?? 0,
  };
}

export default async function AdminHome() {
  const o = await load();
  const attention: { text: string; href: string; tone: "bad" | "warn" }[] = [];
  if (o.failed > 0) attention.push({ text: `${o.failed} social post${o.failed > 1 ? "s" : ""} failed to publish`, href: "/admin/social/doctor", tone: "bad" });
  if (o.newInq > 0) attention.push({ text: `${o.newInq} new inquir${o.newInq > 1 ? "ies" : "y"} waiting for a reply`, href: "/admin/inquiries?status=new", tone: "warn" });
  if (o.dq > 0) attention.push({ text: `${o.dq} destination${o.dq > 1 ? "s" : ""} missing a photo or description`, href: "/admin/data-quality", tone: "warn" });
  for (const t of o.tokens as any[]) {
    const exp = t.refresh_expires_at ?? t.expires_at;
    if (exp) { const days = Math.round((new Date(exp).getTime() - Date.now()) / 864e5); if (days < 14) attention.push({ text: `${t.provider} login expires in ${Math.max(days, 0)} day${days === 1 ? "" : "s"}`, href: "/admin/social/connections", tone: days < 3 ? "bad" : "warn" }); }
  }
  if (o.queued === 0 && o.drafts === 0) attention.push({ text: "Nothing is queued. Generate a reel or carousel to keep the schedule full.", href: "/admin/social/reels", tone: "warn" });

  return (
    <div className="max-w-6xl">
      <h1 className="font-display text-2xl sm:text-3xl text-white">Command centre</h1>
      <p className="text-white/70 text-sm mt-1 mb-6">What needs you today, then your tools.</p>

      <section className="mb-8">
        <h2 className="text-white/70 text-xs font-semibold uppercase tracking-[0.16em] mb-3">Needs attention</h2>
        {attention.length === 0 ? (
          <div className="flex items-center gap-2 p-4 border border-white/15 bg-base-900 text-white"><CheckCircle2 className="w-5 h-5 text-green-400" /> All clear.</div>
        ) : (
          <div className="space-y-2">
            {attention.map((a, i) => (
              <Link key={i} href={a.href} className={`flex items-center gap-3 p-3.5 border bg-base-900 hover:bg-white/[0.04] ${a.tone === "bad" ? "border-red-400/40" : "border-gold-400/40"}`}>
                <AlertTriangle className={`w-4 h-4 shrink-0 ${a.tone === "bad" ? "text-red-300" : "text-gold-400"}`} />
                <span className="text-white text-sm flex-1">{a.text}</span>
                <ArrowRight className="w-4 h-4 text-white/60" />
              </Link>
            ))}
          </div>
        )}
        {o.failedRows.length > 0 && (
          <div className="mt-3 border border-white/10 divide-y divide-white/10">
            {o.failedRows.map((p: any) => (
              <div key={p.id} className="px-3 py-2 text-sm"><span className="text-white">{p.title ?? "Post"}</span> <span className="text-white/60">({p.platform})</span><p className="text-red-300/90 text-xs mt-0.5 truncate">{p.engagement_data?.error ?? "No error recorded"}</p></div>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <Kpi label="Published, 7 days" value={o.pub7} />
        <Kpi label="Queued" value={o.queued} href="/admin/social" />
        <Kpi label="Drafts" value={o.drafts} href="/admin/social" />
        <Kpi label="Failed" value={o.failed} href="/admin/social/doctor" bad={o.failed > 0} />
        <Kpi label="Destinations" value={o.dest} href="/admin/destinations" />
        <Kpi label="Treks" value={o.treks} href="/admin/treks" />
        <Kpi label="Affiliate clicks, 7d" value={o.clicks7} href="/admin/affiliates" icon={<MousePointerClick className="w-3.5 h-3.5" />} />
        <Kpi label="Subscribers" value={o.subs} icon={<Users className="w-3.5 h-3.5" />} />
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2">
          <h2 className="text-white/70 text-xs font-semibold uppercase tracking-[0.16em] mb-3">Power tools</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <Tool href="/admin/social/doctor" icon={<Stethoscope className="w-5 h-5" />} title="Post doctor" desc="Find broken or failed posts, clean stray symbols, requeue in one click." />
            <Tool href="/admin/social/community" icon={<MessageSquarePlus className="w-5 h-5" />} title="Community series" desc="Weekly fact-checked posts for Reddit, Facebook groups and newsletter." />
            <Tool href="/admin/social/reels" icon={<Film className="w-5 h-5" />} title="Reel studio" desc="Fact-checked, text-led reels from your own data." />
            <Tool href="/admin/social/carousel" icon={<Images className="w-5 h-5" />} title="Carousel studio" desc="Multi-slide posts with Commons photos and credits." />
            <Tool href="/admin/discovery" icon={<Search className="w-5 h-5" />} title="Discovery" desc="Find new places from OSM, Wikipedia and Wikidata." />
            <Tool href="/admin/data-quality" icon={<CheckCircle2 className="w-5 h-5" />} title="Data quality" desc="Find and AI-fill gaps in published pages." />
            <Tool href="/admin/inquiries" icon={<Mail className="w-5 h-5" />} title="Inquiries" desc="Leads from the site forms." />
          </div>
        </section>
        <section>
          <h2 className="text-white/70 text-xs font-semibold uppercase tracking-[0.16em] mb-3">Next to publish</h2>
          <div className="border border-white/15 bg-base-900 divide-y divide-white/10">
            {o.next.length === 0 && <p className="p-4 text-white/70 text-sm">Queue is empty.</p>}
            {o.next.map((p: any, i: number) => (
              <div key={i} className="p-3"><p className="text-white text-sm truncate">{p.title ?? "Post"}</p><p className="text-white/65 text-xs mt-0.5">{p.platform} · {p.scheduled_for ? new Date(p.scheduled_for).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" }) : "unscheduled"}</p></div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, href, bad, icon }: { label: string; value: number; href?: string; bad?: boolean; icon?: React.ReactNode }) {
  const inner = (
    <div className={`p-4 border bg-base-900 ${bad ? "border-red-400/50" : "border-white/15"} ${href ? "hover:border-white/40" : ""}`}>
      <p className="text-white/65 text-[11px] uppercase tracking-wider flex items-center gap-1.5">{icon}{label}</p>
      <p className={`font-display text-3xl mt-1 ${bad ? "text-red-300" : "text-white"}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
function Tool({ href, icon, title, desc }: { href: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link href={href} className="flex gap-3 p-4 border border-white/15 bg-base-900 hover:border-white/40 hover:bg-white/[0.03]">
      <span className="text-brand-400 mt-0.5">{icon}</span>
      <span><span className="block text-white text-sm font-semibold">{title}</span><span className="block text-white/70 text-xs mt-0.5">{desc}</span></span>
    </Link>
  );
}
