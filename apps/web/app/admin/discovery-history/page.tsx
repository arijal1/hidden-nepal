import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { CandidateStatusActions } from "@/components/admin/CandidateStatusActions";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  pending: "border-blue-400/30 bg-blue-400/10 text-blue-400",
  imported: "border-emerald-400/30 bg-emerald-400/10 text-emerald-400",
  rejected: "border-red-400/30 bg-red-400/10 text-red-400",
  later: "border-yellow-400/30 bg-yellow-400/10 text-yellow-400",
};

export default async function DiscoveryHistoryPage({
  searchParams,
}: { searchParams: Promise<{ status?: string; category?: string; q?: string }> }) {
  const sp = await searchParams;
  const supabase = createAdminClient();

  let query = supabase.from("import_candidates").select("*").order("trust_score", { ascending: false });
  if (sp.status && sp.status !== "all") query = query.eq("status", sp.status);
  if (sp.category) query = query.eq("category", sp.category);
  if (sp.q) query = query.ilike("name", `%${sp.q}%`);

  const { data: candidates = [] } = await query.limit(500);

  // Counts
  const { data: allRows } = await supabase.from("import_candidates").select("status, category");
  const counts: Record<string, number> = { all: allRows?.length ?? 0, pending: 0, imported: 0, rejected: 0, later: 0 };
  allRows?.forEach((r: any) => { counts[r.status] = (counts[r.status] ?? 0) + 1; });

  const categories = Array.from(new Set((allRows ?? []).map((r: any) => r.category))).sort();

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-display-md text-white mb-2">Discovery History</h1>
        <p className="text-white/40 text-sm">Every candidate ever discovered. Mark them as imported, rejected, or save for later.</p>
      </div>

      {/* Status filter pills */}
      <div className="bg-base-900 border border-white/[0.08] rounded-xl p-4 mb-6">
        <div className="flex flex-wrap gap-2 items-center mb-3">
          {[
            { value: "all", label: `All (${counts.all})` },
            { value: "pending", label: `Pending (${counts.pending})` },
            { value: "later", label: `Saved for later (${counts.later})` },
            { value: "imported", label: `Imported (${counts.imported})` },
            { value: "rejected", label: `Rejected (${counts.rejected})` },
          ].map((p) => {
            const active = (sp.status ?? "all") === p.value;
            return (
              <Link key={p.value}
                href={p.value === "all" ? "/admin/discovery-history" : `/admin/discovery-history?status=${p.value}`}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${active ? "border-brand-500 bg-brand-500/10 text-brand-400" : "border-white/15 text-white/60 hover:border-white/40"}`}>
                {p.label}
              </Link>
            );
          })}
        </div>
        <form className="flex gap-2 items-center">
          <input name="q" type="text" defaultValue={sp.q} placeholder="Search by name…" className="flex-1 bg-white/[0.04] border border-white/[0.1] rounded px-3 py-2 text-white text-sm outline-none focus:border-brand-500" />
          <select name="category" defaultValue={sp.category ?? ""} className="bg-white/[0.04] border border-white/[0.1] rounded px-3 py-2 text-white text-sm">
            <option value="">All categories</option>
            {categories.map((c: any) => <option key={c} value={c}>{c}</option>)}
          </select>
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <button type="submit" className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded text-sm">Filter</button>
        </form>
      </div>

      <p className="text-white/40 text-xs mb-3">{candidates?.length ?? 0} candidates shown</p>

      <div className="space-y-2">
        {(candidates ?? []).map((c: any) => {
          const tsColor = c.trust_score >= 70 ? "text-emerald-400 border-emerald-400/30" : c.trust_score >= 50 ? "text-yellow-400 border-yellow-400/30" : "text-red-400 border-red-400/30";
          return (
            <div key={c.id} className="bg-base-900 border border-white/[0.08] rounded-xl p-4">
              <div className="flex items-start gap-4 flex-wrap">
                {c.image_url && <img src={c.image_url} alt="" className="w-20 h-20 rounded-lg object-cover shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="text-white font-medium truncate">{c.name}</p>
                    {c.name_nepali && <p className="text-white/40 text-xs">{c.name_nepali}</p>}
                    <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                    <span className={`text-xs font-mono border px-2 py-0.5 rounded ${tsColor}`}>{c.trust_score}</span>
                  </div>
                  <p className="text-white/40 text-xs">{c.category} · {c.province} {c.elevation_m ? `· ${c.elevation_m}m` : ""}</p>
                  {c.wiki_summary && <p className="text-white/55 text-xs mt-2 line-clamp-2">{c.wiki_summary}</p>}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(c.trust_reasons ?? []).slice(0, 3).map((r: string, i: number) => (
                      <span key={i} className="text-[10px] font-mono text-emerald-400/70 bg-emerald-400/5 px-1.5 py-0.5 rounded">{r}</span>
                    ))}
                  </div>
                </div>
                <CandidateStatusActions id={c.id} currentStatus={c.status} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
