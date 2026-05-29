import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AffiliatesAdminPage() {
  const supabase = createAdminClient();

  // Time ranges
  const now = new Date();
  const day7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const day30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Total counts
  const { count: total } = await supabase.from("affiliate_clicks").select("*", { count: "exact", head: true });
  const { count: last30 } = await supabase.from("affiliate_clicks").select("*", { count: "exact", head: true }).gte("created_at", day30);
  const { count: last7 } = await supabase.from("affiliate_clicks").select("*", { count: "exact", head: true }).gte("created_at", day7);

  // All clicks (for aggregation)
  const { data: allClicks } = await supabase
    .from("affiliate_clicks")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);

  const clicks = allClicks ?? [];

  // Aggregate by partner
  const partnerCounts: Record<string, number> = {};
  clicks.forEach((c: any) => { partnerCounts[c.partner] = (partnerCounts[c.partner] ?? 0) + 1; });

  // Aggregate by content (top 10)
  const contentCounts: Record<string, { count: number; type: string; slug: string }> = {};
  clicks.forEach((c: any) => {
    const key = `${c.content_type}:${c.content_slug}`;
    if (!contentCounts[key]) contentCounts[key] = { count: 0, type: c.content_type, slug: c.content_slug };
    contentCounts[key].count++;
  });
  const topContent = Object.values(contentCounts).sort((a, b) => b.count - a.count).slice(0, 10);

  // Aggregate by country
  const countryCounts: Record<string, number> = {};
  clicks.forEach((c: any) => {
    if (c.country_code) countryCounts[c.country_code] = (countryCounts[c.country_code] ?? 0) + 1;
  });
  const topCountries = Object.entries(countryCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

  // Aggregate by content type
  const typeCounts: Record<string, number> = {};
  clicks.forEach((c: any) => { typeCounts[c.content_type] = (typeCounts[c.content_type] ?? 0) + 1; });

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-display-md text-white mb-2">Affiliate Analytics</h1>
        <p className="text-white/40 text-sm">Click tracking across all affiliate partners. Conversions tracked separately by each partner's dashboard.</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
        <StatCard label="All time" value={total ?? 0} />
        <StatCard label="Last 30 days" value={last30 ?? 0} />
        <StatCard label="Last 7 days" value={last7 ?? 0} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* By partner */}
        <Card title="Clicks by partner">
          {Object.entries(partnerCounts).length === 0 ? (
            <p className="text-white/40 text-sm">No clicks yet</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(partnerCounts).sort((a, b) => b[1] - a[1]).map(([partner, count]) => (
                <BarRow key={partner} label={partner} value={count} max={Math.max(...Object.values(partnerCounts))} />
              ))}
            </div>
          )}
        </Card>

        {/* By content type */}
        <Card title="Clicks by content type">
          {Object.entries(typeCounts).length === 0 ? (
            <p className="text-white/40 text-sm">No clicks yet</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
                <BarRow key={type} label={type} value={count} max={Math.max(...Object.values(typeCounts))} />
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Top performing content */}
      <Card title="Top 10 pages driving clicks" className="mb-6">
        {topContent.length === 0 ? (
          <p className="text-white/40 text-sm">No clicks yet — share your URLs and start tracking</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-white/40 text-xs uppercase">
                <th className="text-left py-2 font-mono">#</th>
                <th className="text-left py-2 font-mono">Type</th>
                <th className="text-left py-2 font-mono">Page</th>
                <th className="text-right py-2 font-mono">Clicks</th>
              </tr>
            </thead>
            <tbody>
              {topContent.map((item, i) => (
                <tr key={`${item.type}-${item.slug}`} className="border-b border-white/[0.04]">
                  <td className="py-2 text-white/40 font-mono">{i + 1}</td>
                  <td className="py-2 text-white/60">{item.type}</td>
                  <td className="py-2"><a href={`/${item.type === "destination" ? "destinations" : item.type === "trek" ? "treks" : "adventures"}/${item.slug}`} target="_blank" className="text-brand-400 hover:text-brand-300">{item.slug}</a></td>
                  <td className="py-2 text-right text-white font-mono">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Top countries */}
      {topCountries.length > 0 && (
        <Card title="Top countries" className="mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {topCountries.map(([country, count]) => (
              <div key={country} className="bg-white/[0.02] rounded-lg p-3">
                <p className="text-white font-mono text-lg">{country}</p>
                <p className="text-white/40 text-xs">{count} clicks</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recent activity */}
      <Card title="Recent activity (last 20 clicks)">
        {clicks.length === 0 ? (
          <p className="text-white/40 text-sm">No clicks yet</p>
        ) : (
          <div className="space-y-1.5 text-sm">
            {clicks.slice(0, 20).map((c: any) => (
              <div key={c.id} className="flex items-center justify-between py-1.5 border-b border-white/[0.04]">
                <div>
                  <span className="text-brand-400 text-xs font-mono uppercase mr-2">{c.partner}</span>
                  <span className="text-white/70">{c.content_type}/{c.content_slug}</span>
                  {c.country_code && <span className="text-white/30 text-xs ml-2">· {c.country_code}</span>}
                </div>
                <span className="text-white/30 text-xs font-mono">{new Date(c.created_at).toLocaleString("en-US")}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <p className="text-white/30 text-xs mt-8 leading-relaxed">
        Clicks ≠ bookings. Actual conversion data is in each partner's dashboard (e.g., Booking.com Partner Hub → Statistics). Compare click counts here against confirmed reservations there to calculate conversion rate.
      </p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
      <p className="text-white/40 text-xs font-mono uppercase tracking-widest mb-2">{label}</p>
      <p className="text-white font-display text-4xl">{value.toLocaleString("en-US")}</p>
    </div>
  );
}

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-base-900 border border-white/[0.08] rounded-xl p-5 ${className}`}>
      <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-4">{title}</h2>
      {children}
    </div>
  );
}

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-white/75 capitalize">{label}</span>
        <span className="text-white/60 font-mono">{value}</span>
      </div>
      <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
        <div className="h-full bg-brand-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
