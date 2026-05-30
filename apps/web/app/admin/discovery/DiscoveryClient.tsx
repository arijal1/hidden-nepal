"use client";

import { useState } from "react";

type EnrichedHit = {
  source: string;
  source_ids: Record<string, string>;
  name: string;
  name_alt?: string[];
  name_nepali?: string;
  category?: string;
  latitude?: number;
  longitude?: number;
  elevation_m?: number;
  description?: string;
  photos?: { url: string; source: string }[];
  wikipedia_title?: string;
  wikidata_qid?: string;
  confidence_score: number;
  confidence_reasons: string[];
  has_wikipedia: boolean;
  has_photos: boolean;
  source_count: number;
  merged_sources: string[];
};

export function DiscoveryClient() {
  const [tab, setTab] = useState<"search" | "bulk" | "queue">("search");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<EnrichedHit[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setLoading(true);
    setError(null);
    setHits([]);
    try {
      const r = await fetch("/api/admin/discovery/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });
      const data = await r.json();
      if (!data.success) throw new Error(data.error ?? "Search failed");
      setHits(data.hits);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-950 px-5 py-10">
      <div className="max-w-[1200px] mx-auto">
        <header className="mb-8">
          <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2">Admin</p>
          <h1 className="text-white font-display text-3xl md:text-4xl">Discovery Dashboard</h1>
          <p className="text-white/55 text-sm mt-2">Find Nepal locations across OSM, Wikipedia, Wikidata, and Mapbox.</p>
        </header>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-white/[0.08] mb-6">
          {[
            { id: "search", label: "Search" },
            { id: "bulk", label: "Bulk Find" },
            { id: "queue", label: "Review Queue" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                tab === t.id ? "text-brand-400 border-brand-500" : "text-white/45 border-transparent hover:text-white/70"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "search" && (
          <>
            <form onSubmit={runSearch} className="flex gap-2 mb-6">
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search any place in Nepal: 'Tilicho lake', 'Lo Manthang', 'Tansen', 'Dolpo'..."
                className="flex-1 bg-white/[0.04] border border-white/[0.1] rounded-md px-4 py-3 text-white placeholder-white/30 focus:border-brand-500 outline-none"
              />
              <button
                type="submit"
                disabled={loading || query.trim().length < 2}
                className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-6 py-3 rounded-md transition-all disabled:opacity-50"
              >
                {loading ? "Searching…" : "Search"}
              </button>
            </form>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-md px-4 py-3 text-red-400 text-sm mb-4">
                {error}
              </div>
            )}

            {loading && (
              <p className="text-white/45 text-sm">Querying OSM + Wikipedia + Wikidata + Mapbox in parallel...</p>
            )}

            {hits.length > 0 && (
              <p className="text-white/55 text-sm mb-4">Found {hits.length} candidates, ranked by confidence:</p>
            )}

            <div className="space-y-3">
              {hits.map((h, i) => (
                <HitCard key={`${h.source_ids.osm_id ?? h.wikidata_qid ?? h.name}-${i}`} hit={h} />
              ))}
            </div>
          </>
        )}

        {tab === "bulk" && <BulkFindTab />}

        {tab === "queue" && <QueueTab />}
      </div>
    </div>
  );
}

function HitCard({ hit }: { hit: EnrichedHit }) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const photo = hit.photos?.[0]?.url;

  const scoreColor =
    hit.confidence_score >= 70 ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
    hit.confidence_score >= 40 ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" :
    "bg-white/[0.05] text-white/50 border-white/[0.1]";

  async function addToQueue(entityType: string) {
    setSaving(true);
    try {
      const r = await fetch("/api/admin/discovery/queue/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hit, entityType }),
      });
      if (r.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5 hover:border-white/[0.15] transition-colors">
      <div className="flex gap-4">
        {photo && (
          <img src={photo} alt={hit.name} className="w-24 h-24 object-cover rounded-md border border-white/[0.08]" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h3 className="text-white font-display text-lg leading-tight">{hit.name}</h3>
              {hit.name_nepali && <p className="text-white/45 text-sm font-mono mt-0.5">{hit.name_nepali}</p>}
            </div>
            <div className={`px-2.5 py-1 rounded-md text-xs font-mono border ${scoreColor}`}>
              {hit.confidence_score}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2 text-[10px] font-mono">
            {hit.category && <span className="bg-white/[0.05] border border-white/[0.08] text-white/55 px-2 py-0.5 rounded">{hit.category}</span>}
            {hit.elevation_m && <span className="bg-white/[0.05] border border-white/[0.08] text-white/55 px-2 py-0.5 rounded">{hit.elevation_m}m</span>}
            {hit.merged_sources.map(s => (
              <span key={s} className="bg-brand-500/10 border border-brand-500/20 text-brand-400 px-2 py-0.5 rounded">{s}</span>
            ))}
          </div>

          {hit.description && (
            <p className="text-white/65 text-sm leading-relaxed line-clamp-2 mb-2">{hit.description}</p>
          )}

          <div className="text-white/30 text-[11px] font-mono mb-3">
            {hit.confidence_reasons.join(" · ")}
          </div>

          {hit.latitude && hit.longitude && (
            <p className="text-white/30 text-[11px] font-mono mb-3">{hit.latitude.toFixed(4)}, {hit.longitude.toFixed(4)}</p>
          )}

          <div className="flex gap-2 flex-wrap">
            {saved ? (
              <span className="text-emerald-400 text-xs px-3 py-1.5 bg-emerald-500/10 rounded border border-emerald-500/20">✓ Added to queue</span>
            ) : (
              <>
                <button onClick={() => addToQueue("destination")} disabled={saving} className="bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 text-xs px-3 py-1.5 rounded border border-brand-500/30 transition-colors disabled:opacity-50">+ Destination</button>
                <button onClick={() => addToQueue("trek")} disabled={saving} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 text-xs px-3 py-1.5 rounded border border-white/[0.08] transition-colors disabled:opacity-50">+ Trek</button>
                <button onClick={() => addToQueue("adventure")} disabled={saving} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 text-xs px-3 py-1.5 rounded border border-white/[0.08] transition-colors disabled:opacity-50">+ Adventure</button>
              </>
            )}
            {hit.wikipedia_title && (
              <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(hit.wikipedia_title)}`} target="_blank" rel="noopener noreferrer" className="text-white/35 hover:text-white/55 text-xs px-3 py-1.5 rounded border border-white/[0.08] transition-colors">Wikipedia ↗</a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


function QueueTab() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<any>(null);

  async function loadQueue() {
    setLoading(true);
    const r = await fetch("/api/admin/discovery/queue");
    const data = await r.json();
    setCandidates(data.candidates ?? []);
    setCurrentIdx(0);
    setLoading(false);
  }

  // Load on mount
  useState(() => { loadQueue(); });

  const current = candidates[currentIdx];

  async function approve() {
    if (!current) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/discovery/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: current.id, edits: editing }),
      });
      const data = await r.json();
      if (data.success) {
        setMsg(`✓ Promoted to ${data.promotedTo}. Edit at ${data.editUrl}`);
        setEditing(null);
        // Advance + remove from list
        setCandidates(prev => prev.filter((_, i) => i !== currentIdx));
        if (currentIdx >= candidates.length - 1) setCurrentIdx(Math.max(0, currentIdx - 1));
      } else {
        setMsg(`✗ ${data.error}`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    if (!current) return;
    const reason = prompt("Reason for rejection (optional):");
    if (reason === null) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/discovery/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: current.id, reason }),
      });
      const data = await r.json();
      if (data.success) {
        setMsg("✗ Rejected");
        setCandidates(prev => prev.filter((_, i) => i !== currentIdx));
        if (currentIdx >= candidates.length - 1) setCurrentIdx(Math.max(0, currentIdx - 1));
      }
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="text-white/45 text-sm">Loading queue...</p>;

  if (candidates.length === 0) {
    return (
      <div className="bg-base-900 border border-white/[0.08] rounded-xl p-12 text-center">
        <p className="text-white/40 text-2xl mb-2">🎉</p>
        <p className="text-white/65 text-base">Queue is empty</p>
        <p className="text-white/35 text-sm mt-2">All candidates reviewed. Search or run Bulk Find to add more.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-white/55 text-sm">
          <span className="text-white">{currentIdx + 1}</span> of {candidates.length} pending
        </p>
        <button onClick={loadQueue} className="text-brand-400 hover:text-brand-300 text-xs font-mono">↻ Reload</button>
      </div>

      {msg && (
        <div className={`mb-4 px-4 py-3 rounded-md text-sm ${msg.startsWith("✓") ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" : "bg-red-500/10 border border-red-500/30 text-red-400"}`}>
          {msg}
        </div>
      )}

      {current && (
        <div className="bg-base-900 border border-white/[0.08] rounded-xl overflow-hidden">
          {current.photos?.[0]?.url && (
            <img src={current.photos[0].url} alt={current.name} className="w-full h-64 object-cover" />
          )}
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <input
                  type="text"
                  defaultValue={current.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                  className="bg-transparent text-white font-display text-2xl border-b border-white/[0.08] focus:border-brand-500 outline-none w-full pb-1"
                />
                {current.name_nepali && <p className="text-white/45 text-sm font-mono mt-1">{current.name_nepali}</p>}
              </div>
              <div className={`px-3 py-1.5 rounded-md text-sm font-mono border ${
                current.confidence_score >= 70 ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
                current.confidence_score >= 40 ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" :
                "bg-white/[0.05] text-white/50 border-white/[0.1]"
              }`}>
                {current.confidence_score}/100
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4 text-[10px] font-mono">
              <span className="bg-brand-500/15 border border-brand-500/30 text-brand-400 px-2 py-0.5 rounded uppercase">{current.entity_type}</span>
              {current.category && <span className="bg-white/[0.05] border border-white/[0.08] text-white/55 px-2 py-0.5 rounded">{current.category}</span>}
              {current.elevation_m && <span className="bg-white/[0.05] border border-white/[0.08] text-white/55 px-2 py-0.5 rounded">{current.elevation_m}m</span>}
              {(current.raw_data?.merged_sources ?? [current.source]).map((s: string) => (
                <span key={s} className="bg-white/[0.04] border border-white/[0.08] text-white/45 px-2 py-0.5 rounded">{s}</span>
              ))}
            </div>

            <div className="mb-4">
              <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-2 block">Description</label>
              <textarea
                defaultValue={current.description ?? ""}
                onChange={e => setEditing({ ...editing, description: e.target.value })}
                rows={4}
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white/85 text-sm focus:border-brand-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div>
                <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Slug</label>
                <input
                  type="text"
                  defaultValue={current.slug_suggested ?? ""}
                  onChange={e => setEditing({ ...editing, slug_suggested: e.target.value })}
                  className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-1.5 text-white/85 text-sm focus:border-brand-500 outline-none font-mono"
                />
              </div>
              <div>
                <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Province *</label>
                <select
                  defaultValue={current.province ?? "Bagmati"}
                  onChange={e => setEditing({ ...editing, province: e.target.value })}
                  className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-1.5 text-white/85 text-sm focus:border-brand-500 outline-none"
                >
                  {["Koshi","Madhesh","Bagmati","Gandaki","Lumbini","Karnali","Sudurpashchim"].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Category *</label>
                <select
                  defaultValue={current.category ?? "hidden_gem"}
                  onChange={e => setEditing({ ...editing, category: e.target.value })}
                  className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-1.5 text-white/85 text-sm focus:border-brand-500 outline-none"
                >
                  {["city","village","lake","trek","temple","waterfall","viewpoint","valley","park","cultural","hidden_gem"].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Latitude *</label>
                <input
                  type="number"
                  step="0.0001"
                  defaultValue={current.latitude ?? ""}
                  onChange={e => setEditing({ ...editing, latitude: parseFloat(e.target.value) })}
                  placeholder="e.g. 27.7104"
                  className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-1.5 text-white/85 text-sm focus:border-brand-500 outline-none font-mono"
                />
              </div>
              <div>
                <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Longitude *</label>
                <input
                  type="number"
                  step="0.0001"
                  defaultValue={current.longitude ?? ""}
                  onChange={e => setEditing({ ...editing, longitude: parseFloat(e.target.value) })}
                  placeholder="e.g. 85.3489"
                  className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-1.5 text-white/85 text-sm focus:border-brand-500 outline-none font-mono"
                />
              </div>
            </div>

            {current.confidence_reasons?.length > 0 && (
              <div className="text-white/35 text-[11px] font-mono mb-4">
                {current.confidence_reasons.join(" · ")}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-4 border-t border-white/[0.06]">
              <button onClick={approve} disabled={busy} className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium px-5 py-2.5 rounded-md text-sm disabled:opacity-50">
                {busy ? "..." : "✓ Approve & Publish as Draft"}
              </button>
              <button onClick={reject} disabled={busy} className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 font-medium px-5 py-2.5 rounded-md text-sm disabled:opacity-50">
                ✗ Reject
              </button>
              <button onClick={() => { setCurrentIdx(i => Math.min(candidates.length - 1, i + 1)); setEditing(null); }} disabled={currentIdx >= candidates.length - 1} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] px-5 py-2.5 rounded-md text-sm disabled:opacity-30">
                Skip →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const BULK_CATS = ["peak","heritage","temple","monastery","waterfall","lake","viewpoint","town","village","museum","park","fort","cave","hot_spring"];
const PROVINCES_LIST = ["","Koshi","Madhesh","Bagmati","Gandaki","Lumbini","Karnali","Sudurpashchim"];

function BulkFindTab() {
  const [category, setCategory] = useState("peak");
  const [province, setProvince] = useState("");
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<any[]>([]);
  const [stats, setStats] = useState<{ total: number; fresh: number; duplicates: number } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function runBulkFind() {
    setLoading(true);
    setMsg(null);
    setHits([]);
    setSelected(new Set());
    try {
      const r = await fetch("/api/admin/discovery/bulk-find", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, province: province || undefined, limit }),
      });
      const data = await r.json();
      if (!data.success) {
        setMsg(`✗ ${data.error}`);
        return;
      }
      setHits(data.hits);
      setStats({ total: data.total, fresh: data.fresh, duplicates: data.duplicates });
    } catch (e: any) {
      setMsg(`✗ ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  function toggleAll() {
    if (selected.size === hits.length) setSelected(new Set());
    else setSelected(new Set(hits.map(h => h.source_ids.osm_id)));
  }

  async function addSelected(entityType: string) {
    const toAdd = hits.filter(h => selected.has(h.source_ids.osm_id));
    if (toAdd.length === 0) return;
    setAdding(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/discovery/queue/bulk-add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hits: toAdd, entityType }),
      });
      const data = await r.json();
      if (data.success) {
        setMsg(`✓ Added ${data.added} of ${data.requested} to ${entityType} queue`);
        setHits(hits.filter(h => !selected.has(h.source_ids.osm_id)));
        setSelected(new Set());
      } else {
        setMsg(`✗ ${data.error}`);
      }
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none">
              {BULK_CATS.map(c => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
            </select>
          </div>
          <div>
            <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Province (optional)</label>
            <select value={province} onChange={e => setProvince(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none">
              {PROVINCES_LIST.map(p => <option key={p} value={p}>{p || "All Nepal"}</option>)}
            </select>
          </div>
          <div>
            <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Limit</label>
            <input type="number" value={limit} onChange={e => setLimit(parseInt(e.target.value))} min={10} max={300} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none font-mono" />
          </div>
          <div className="flex items-end">
            <button onClick={runBulkFind} disabled={loading} className="w-full bg-brand-500 hover:bg-brand-600 text-white font-medium py-2 rounded-md transition-all disabled:opacity-50">
              {loading ? "Querying OSM..." : "Find candidates"}
            </button>
          </div>
        </div>
        <p className="text-white/35 text-[11px]">Queries OpenStreetMap Overpass API directly. Duplicates (already in queue) are auto-filtered.</p>
      </div>

      {msg && (
        <div className={`mb-4 px-4 py-3 rounded-md text-sm ${msg.startsWith("✓") ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" : "bg-red-500/10 border border-red-500/30 text-red-400"}`}>{msg}</div>
      )}

      {stats && (
        <div className="flex items-center gap-4 mb-4 text-sm">
          <span className="text-white/65"><span className="text-white font-medium">{stats.fresh}</span> new candidates</span>
          {stats.duplicates > 0 && <span className="text-white/35">({stats.duplicates} duplicates filtered)</span>}
        </div>
      )}

      {hits.length > 0 && (
        <>
          <div className="sticky top-0 z-10 bg-base-950 py-3 mb-3 flex items-center gap-3 flex-wrap border-b border-white/[0.06]">
            <button onClick={toggleAll} className="text-brand-400 hover:text-brand-300 text-xs font-mono">
              {selected.size === hits.length ? "Deselect all" : "Select all"}
            </button>
            <span className="text-white/45 text-xs">{selected.size} selected</span>
            <div className="flex-1" />
            {selected.size > 0 && (
              <div className="flex gap-2">
                <button onClick={() => addSelected("destination")} disabled={adding} className="bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 border border-brand-500/30 text-xs font-medium px-4 py-1.5 rounded transition-all disabled:opacity-50">
                  → Destinations ({selected.size})
                </button>
                <button onClick={() => addSelected("trek")} disabled={adding} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs font-medium px-4 py-1.5 rounded transition-all disabled:opacity-50">
                  → Treks ({selected.size})
                </button>
                <button onClick={() => addSelected("adventure")} disabled={adding} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs font-medium px-4 py-1.5 rounded transition-all disabled:opacity-50">
                  → Adventures ({selected.size})
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {hits.map(h => {
              const id = h.source_ids.osm_id;
              const isSelected = selected.has(id);
              return (
                <div
                  key={id}
                  onClick={() => {
                    const next = new Set(selected);
                    if (isSelected) next.delete(id); else next.add(id);
                    setSelected(next);
                  }}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${isSelected ? "bg-brand-500/10 border-brand-500/40" : "bg-base-900 border-white/[0.06] hover:border-white/[0.15]"}`}
                >
                  <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 accent-brand-500" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-white text-sm font-medium truncate">{h.name}</p>
                      {h.elevation_m && <span className="text-white/40 text-[10px] font-mono">{h.elevation_m}m</span>}
                      {h.wikipedia_title && <span className="bg-emerald-500/15 text-emerald-400 text-[10px] px-1.5 py-0.5 rounded font-mono">wiki</span>}
                    </div>
                    {h.name_nepali && <p className="text-white/35 text-[11px] font-mono">{h.name_nepali}</p>}
                    <p className="text-white/30 text-[10px] font-mono">{h.latitude?.toFixed(4)}, {h.longitude?.toFixed(4)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {hits.length === 0 && stats && (
        <div className="bg-base-900 border border-white/[0.08] rounded-xl p-8 text-center">
          <p className="text-white/40 text-sm">All {stats.total} results are already in your queue or approved. Try a different category or province.</p>
        </div>
      )}
    </div>
  );
}

const BULK_CATS = ["peak","heritage","temple","monastery","waterfall","lake","viewpoint","town","village","museum","park","fort","cave","hot_spring"];
const PROVINCES_LIST = ["","Koshi","Madhesh","Bagmati","Gandaki","Lumbini","Karnali","Sudurpashchim"];

function BulkFindTab() {
  const [category, setCategory] = useState("peak");
  const [province, setProvince] = useState("");
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<any[]>([]);
  const [stats, setStats] = useState<{ total: number; fresh: number; duplicates: number } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function runBulkFind() {
    setLoading(true);
    setMsg(null);
    setHits([]);
    setSelected(new Set());
    try {
      const r = await fetch("/api/admin/discovery/bulk-find", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, province: province || undefined, limit }),
      });
      const data = await r.json();
      if (!data.success) {
        setMsg(`✗ ${data.error}`);
        return;
      }
      setHits(data.hits);
      setStats({ total: data.total, fresh: data.fresh, duplicates: data.duplicates });
    } catch (e: any) {
      setMsg(`✗ ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  function toggleAll() {
    if (selected.size === hits.length) setSelected(new Set());
    else setSelected(new Set(hits.map(h => h.source_ids.osm_id)));
  }

  async function addSelected(entityType: string) {
    const toAdd = hits.filter(h => selected.has(h.source_ids.osm_id));
    if (toAdd.length === 0) return;
    setAdding(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/discovery/queue/bulk-add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hits: toAdd, entityType }),
      });
      const data = await r.json();
      if (data.success) {
        setMsg(`✓ Added ${data.added} of ${data.requested} to ${entityType} queue`);
        setHits(hits.filter(h => !selected.has(h.source_ids.osm_id)));
        setSelected(new Set());
      } else {
        setMsg(`✗ ${data.error}`);
      }
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none">
              {BULK_CATS.map(c => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
            </select>
          </div>
          <div>
            <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Province (optional)</label>
            <select value={province} onChange={e => setProvince(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none">
              {PROVINCES_LIST.map(p => <option key={p} value={p}>{p || "All Nepal"}</option>)}
            </select>
          </div>
          <div>
            <label className="text-white/45 text-xs font-mono uppercase tracking-wider mb-1 block">Limit</label>
            <input type="number" value={limit} onChange={e => setLimit(parseInt(e.target.value))} min={10} max={300} className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none font-mono" />
          </div>
          <div className="flex items-end">
            <button onClick={runBulkFind} disabled={loading} className="w-full bg-brand-500 hover:bg-brand-600 text-white font-medium py-2 rounded-md transition-all disabled:opacity-50">
              {loading ? "Querying OSM..." : "Find candidates"}
            </button>
          </div>
        </div>
        <p className="text-white/35 text-[11px]">Queries OpenStreetMap Overpass API directly. Duplicates (already in queue) are auto-filtered.</p>
      </div>

      {msg && (
        <div className={`mb-4 px-4 py-3 rounded-md text-sm ${msg.startsWith("✓") ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" : "bg-red-500/10 border border-red-500/30 text-red-400"}`}>{msg}</div>
      )}

      {stats && (
        <div className="flex items-center gap-4 mb-4 text-sm">
          <span className="text-white/65"><span className="text-white font-medium">{stats.fresh}</span> new candidates</span>
          {stats.duplicates > 0 && <span className="text-white/35">({stats.duplicates} duplicates filtered)</span>}
        </div>
      )}

      {hits.length > 0 && (
        <>
          <div className="sticky top-0 z-10 bg-base-950 py-3 mb-3 flex items-center gap-3 flex-wrap border-b border-white/[0.06]">
            <button onClick={toggleAll} className="text-brand-400 hover:text-brand-300 text-xs font-mono">
              {selected.size === hits.length ? "Deselect all" : "Select all"}
            </button>
            <span className="text-white/45 text-xs">{selected.size} selected</span>
            <div className="flex-1" />
            {selected.size > 0 && (
              <div className="flex gap-2">
                <button onClick={() => addSelected("destination")} disabled={adding} className="bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 border border-brand-500/30 text-xs font-medium px-4 py-1.5 rounded transition-all disabled:opacity-50">
                  → Destinations ({selected.size})
                </button>
                <button onClick={() => addSelected("trek")} disabled={adding} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs font-medium px-4 py-1.5 rounded transition-all disabled:opacity-50">
                  → Treks ({selected.size})
                </button>
                <button onClick={() => addSelected("adventure")} disabled={adding} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs font-medium px-4 py-1.5 rounded transition-all disabled:opacity-50">
                  → Adventures ({selected.size})
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {hits.map(h => {
              const id = h.source_ids.osm_id;
              const isSelected = selected.has(id);
              return (
                <div
                  key={id}
                  onClick={() => {
                    const next = new Set(selected);
                    if (isSelected) next.delete(id); else next.add(id);
                    setSelected(next);
                  }}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${isSelected ? "bg-brand-500/10 border-brand-500/40" : "bg-base-900 border-white/[0.06] hover:border-white/[0.15]"}`}
                >
                  <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 accent-brand-500" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-white text-sm font-medium truncate">{h.name}</p>
                      {h.elevation_m && <span className="text-white/40 text-[10px] font-mono">{h.elevation_m}m</span>}
                      {h.wikipedia_title && <span className="bg-emerald-500/15 text-emerald-400 text-[10px] px-1.5 py-0.5 rounded font-mono">wiki</span>}
                    </div>
                    {h.name_nepali && <p className="text-white/35 text-[11px] font-mono">{h.name_nepali}</p>}
                    <p className="text-white/30 text-[10px] font-mono">{h.latitude?.toFixed(4)}, {h.longitude?.toFixed(4)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {hits.length === 0 && stats && (
        <div className="bg-base-900 border border-white/[0.08] rounded-xl p-8 text-center">
          <p className="text-white/40 text-sm">All {stats.total} results are already in your queue or approved. Try a different category or province.</p>
        </div>
      )}
    </div>
  );
}