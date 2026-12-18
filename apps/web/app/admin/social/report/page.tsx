import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";

export const metadata = { title: "Social report — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type Row = { id: string; platform: string; template: string | null; entity_name: string; title: string | null; published_at: string; platform_post_url: string | null; click_count: number | null; engagement_data: any };

const score = (e: any) => (e?.latest?.likes ?? 0) + 2 * (e?.latest?.comments ?? 0) + 3 * (e?.latest?.saved ?? 0) + 4 * (e?.latest?.shares ?? 0);
const n = (v: unknown) => (typeof v === "number" ? v : 0);

export default async function ReportPage() {
  const { sessionClaims } = await auth();
  if ((sessionClaims?.metadata as { role?: string })?.role !== "admin") redirect("/");
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data } = await createAdminClient()
    .from("social_posts")
    .select("id,platform,template,entity_name,title,published_at,platform_post_url,click_count,engagement_data")
    .eq("status", "published").gte("published_at", since).order("published_at", { ascending: false }).limit(300);
  const rows = (data ?? []) as Row[];

  const group = (key: (r: Row) => string) => {
    const m = new Map<string, Row[]>();
    for (const r of rows) m.set(key(r), [...(m.get(key(r)) ?? []), r]);
    return [...m.entries()].map(([k, rs]) => {
      const sum = (f: (r: Row) => number) => rs.reduce((a, r) => a + f(r), 0);
      return { k, posts: rs.length, score: sum((r) => score(r.engagement_data)) / rs.length,
        likes: sum((r) => n(r.engagement_data?.latest?.likes)), comments: sum((r) => n(r.engagement_data?.latest?.comments)),
        saves: sum((r) => n(r.engagement_data?.latest?.saved)), shares: sum((r) => n(r.engagement_data?.latest?.shares)),
        reach: sum((r) => n(r.engagement_data?.latest?.reach ?? r.engagement_data?.latest?.views)), clicks: sum((r) => n(r.click_count)) };
    }).sort((a, b) => b.score - a.score);
  };
  const bySeries = group((r) => r.template ?? "other");
  const byPlatform = group((r) => r.platform);
  const overall = rows.length ? rows.reduce((a, r) => a + score(r.engagement_data), 0) / rows.length : 0;
  const verdict = (g: { posts: number; score: number }) => g.posts < 3 ? "Too early (need 3+ posts)" : g.score > overall * 1.2 ? "Do more" : g.score < overall * 0.6 ? "Drop or rework" : "Keep testing";
  const top = [...rows].sort((a, b) => score(b.engagement_data) - score(a.engagement_data)).slice(0, 5);

  const Table = ({ title, items }: { title: string; items: ReturnType<typeof group> }) => (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full text-left text-xs">
          <thead className="bg-white/[0.04] text-white/75"><tr>{["", "Posts", "Avg score", "Likes", "Comments", "Saves", "Shares", "Reach/views", "Clicks", "Verdict"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{items.map((g) => (
            <tr key={g.k} className="border-t border-white/[0.06]">
              <td className="px-3 py-2 font-medium">{g.k}</td><td className="px-3 py-2">{g.posts}</td><td className="px-3 py-2">{g.score.toFixed(1)}</td>
              <td className="px-3 py-2">{g.likes}</td><td className="px-3 py-2">{g.comments}</td><td className="px-3 py-2">{g.saves}</td><td className="px-3 py-2">{g.shares}</td>
              <td className="px-3 py-2">{g.reach}</td><td className="px-3 py-2">{g.clicks}</td><td className="px-3 py-2 text-brand-400">{verdict(g)}</td>
            </tr>))}
            {!items.length && <tr><td className="px-3 py-4 text-white/70" colSpan={10}>No published posts in the last 30 days.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="max-w-5xl space-y-8 p-6 text-white">
      <div>
        <h1 className="text-2xl font-bold">Social report</h1>
        <p className="text-sm text-white/75">Last 30 days · {rows.length} posts · score = likes + 2×comments + 3×saves + 4×shares. Numbers refresh daily at 06:00 UTC.</p>
      </div>
      <Table title="By series" items={bySeries} />
      <Table title="By platform" items={byPlatform} />
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Top posts</h2>
        {top.map((r) => (
          <p key={r.id} className="text-sm">
            <span className="text-brand-400">{score(r.engagement_data)}</span> · {r.platform} · {r.title ?? r.entity_name}{" "}
            {r.platform_post_url && <a href={r.platform_post_url} target="_blank" rel="noopener noreferrer" className="text-white/70 underline">open</a>}
          </p>
        ))}
      </section>
      <p className="text-xs text-white/70">Rule of thumb from the strategy: keep series with above-average saves and shares; drop any with 3 flat posts in a row.</p>
    </div>
  );
}
