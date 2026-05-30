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

        {tab === "bulk" && (
          <div className="bg-base-900 border border-white/[0.08] rounded-xl p-8 text-center">
            <p className="text-white/40 text-sm">Bulk Find — coming in Phase 2</p>
          </div>
        )}

        {tab === "queue" && (
          <div className="bg-base-900 border border-white/[0.08] rounded-xl p-8 text-center">
            <p className="text-white/40 text-sm">Review Queue — coming in Phase 2</p>
          </div>
        )}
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
