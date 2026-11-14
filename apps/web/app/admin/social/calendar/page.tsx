import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { CancelButton } from "./CancelButton";

export const metadata = { title: "Social calendar — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type P = { id: string; platform: string; title: string | null; status: string; scheduled_for: string | null; published_at: string | null; platform_post_url: string | null; caption: string | null };

export default async function CalendarPage() {
  const { sessionClaims } = await auth();
  if ((sessionClaims?.metadata as { role?: string })?.role !== "admin") redirect("/");
  const db = createAdminClient();
  const [q, d, h] = await Promise.all([
    db.from("social_posts").select("id,platform,title,status,scheduled_for,published_at,platform_post_url,caption").eq("status", "approved").not("scheduled_for", "is", null).order("scheduled_for"),
    db.from("social_posts").select("id,platform,title,status,scheduled_for,published_at,platform_post_url,caption").in("status", ["published", "failed"]).order("published_at", { ascending: false, nullsFirst: false }).limit(15),
    db.from("social_posts").select("id,platform,title,scheduled_for,rejection_reason").eq("status", "pending").eq("generated_by", "auto-reels").order("scheduled_for"),
  ]);
  const held = (h.data ?? []) as { id: string; title: string | null; scheduled_for: string | null; rejection_reason: string | null }[];
  const queued = (q.data ?? []) as P[], recent = (d.data ?? []) as P[];
  const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("en-AU", { timeZone: "Australia/Sydney", dateStyle: "medium", timeStyle: "short" }) : "");
  return (
    <div className="max-w-4xl space-y-8 p-6 text-white">
      <div>
        <h1 className="text-2xl font-bold">Social calendar</h1>
        <p className="text-sm text-white/50">Scheduled posts go out when the publish job runs after their time (times shown in Sydney). Schedule from Reel Studio or Carousel Studio.</p>
      </div>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Queued ({queued.length})</h2>
        {queued.length === 0 && <p className="text-sm text-white/40">Nothing queued.</p>}
        {queued.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3 text-sm">
            <div><p className="font-medium">{p.title} <span className="text-white/40">· {p.platform}</span></p><p className="text-xs text-white/50">{fmt(p.scheduled_for)}</p></div>
            <CancelButton id={p.id} />
          </div>
        ))}
      </section>
      {held.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-amber-300">Held back ({held.length})</h2>
          <p className="text-xs text-white/50">The auto-Reel job did not post these: they failed the fact-check or lacked licensed photos. Make them in Reel Studio, or fix the destination text and re-run the job.</p>
          {held.map((p) => (
            <div key={p.id} className="rounded-lg border border-amber-400/30 p-3 text-sm"><p className="font-medium">{p.title} <span className="text-white/40">· due {fmt(p.scheduled_for)}</span></p><p className="text-xs text-white/60">{p.rejection_reason}</p></div>
          ))}
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Recent</h2>
        {recent.map((p) => (
          <p key={p.id} className="text-sm"><span className={p.status === "published" ? "text-emerald-400" : "text-red-400"}>{p.status}</span> · {p.platform} · {p.title} · <span className="text-white/40">{fmt(p.published_at ?? p.scheduled_for)}</span>{" "}
            {p.platform_post_url && <a href={p.platform_post_url} target="_blank" rel="noopener noreferrer" className="text-white/40 underline">open</a>}</p>
        ))}
      </section>
    </div>
  );
}
