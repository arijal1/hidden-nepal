"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Eraser, RotateCcw, Trash2, RefreshCw } from "lucide-react";

type P = { id: string; platform: string; title: string | null; status: string; scheduledFor: string | null; error: string | null; caption: string; cleaned: string; hashtags: string[]; problems: string[]; needsClean: boolean };
type Filter = "attention" | "failed" | "queued" | "all";

export function DoctorClient() {
  const [posts, setPosts] = useState<P[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("attention");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch("/api/admin/social/doctor");
    const j = await r.json();
    setPosts(j.posts ?? []); setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => posts.filter((p) =>
    filter === "all" ? true : filter === "failed" ? p.status === "failed" : filter === "queued" ? p.status === "approved" : (p.status === "failed" || p.problems.length > 0 || p.needsClean)), [posts, filter]);

  async function act(action: "clean" | "requeue" | "delete", ids: string[], caption?: string) {
    if (action === "delete" && !confirm(`Delete ${ids.length} post(s)?`)) return;
    setMsg("Working...");
    const r = await fetch("/api/admin/social/doctor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ids, caption }) });
    const j = await r.json();
    const bad = (j.results ?? []).filter((x: any) => !x.ok);
    setMsg(`${(j.results ?? []).length - bad.length} done${bad.length ? `, ${bad.length} blocked: ${bad[0].note}` : ""}`);
    setSel(new Set()); await load();
  }
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const ids = [...sel];

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-2xl text-white">Post doctor</h1>
          <p className="text-white/70 text-sm mt-1">Finds posts with broken text, missing captions or failed publishes. Cleans stray symbols, then re-queues safely.</p>
        </div>
        <button onClick={load} className="inline-flex items-center gap-2 px-3 py-2 border border-white/20 text-white text-sm hover:bg-white/10"><RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh</button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {(["attention", "failed", "queued", "all"] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border ${filter === f ? "bg-white text-black border-white" : "border-white/20 text-white/80 hover:bg-white/10"}`}>{f === "attention" ? "Needs attention" : f}</button>
        ))}
        <span className="ml-auto text-white/70 text-sm self-center">{shown.length} shown</span>
      </div>

      {ids.length > 0 && (
        <div className="sticky top-14 lg:top-2 z-20 mb-4 flex flex-wrap items-center gap-2 p-3 bg-base-900 border border-white/20">
          <span className="text-white text-sm mr-2">{ids.length} selected</span>
          <button onClick={() => act("clean", ids)} className="px-3 py-1.5 text-sm bg-white/10 text-white hover:bg-white/20 inline-flex items-center gap-1.5"><Eraser className="w-4 h-4" />Clean text</button>
          <button onClick={() => act("requeue", ids)} className="px-3 py-1.5 text-sm bg-brand-600 text-white hover:bg-brand-500 inline-flex items-center gap-1.5"><RotateCcw className="w-4 h-4" />Clean and requeue</button>
          <button onClick={() => act("delete", ids)} className="px-3 py-1.5 text-sm text-red-300 border border-red-400/40 hover:bg-red-500/10 inline-flex items-center gap-1.5"><Trash2 className="w-4 h-4" />Delete</button>
        </div>
      )}
      {msg && <p className="mb-3 text-sm text-gold-400">{msg}</p>}

      <div className="space-y-3">
        {shown.length === 0 && !loading && <div className="p-8 border border-white/10 text-white/80 text-center"><CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-green-400" />Nothing needs attention.</div>}
        {shown.map((p) => {
          const text = edit[p.id] ?? p.cleaned;
          return (
            <div key={p.id} className="border border-white/15 bg-base-900 p-4">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={sel.has(p.id)} onChange={() => toggle(p.id)} className="mt-1 w-4 h-4" aria-label="Select" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-white font-medium truncate">{p.title ?? "Untitled"}</span>
                    <span className="text-[11px] uppercase tracking-wider px-1.5 py-0.5 bg-white/10 text-white/85">{p.platform}</span>
                    <span className={`text-[11px] uppercase tracking-wider px-1.5 py-0.5 ${p.status === "failed" ? "bg-red-500/20 text-red-300" : "bg-white/10 text-white/85"}`}>{p.status}</span>
                  </div>
                  {(p.error || p.problems.length > 0) && (
                    <p className="text-sm text-red-300 flex gap-1.5 items-start mb-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /><span>{[p.error, ...p.problems].filter(Boolean).join(" · ")}</span></p>
                  )}
                  {p.needsClean && <p className="text-xs text-gold-400 mb-2">Stray symbols or formatting found. Cleaned version shown.</p>}
                  <textarea value={text} onChange={(e) => setEdit((s) => ({ ...s, [p.id]: e.target.value }))} rows={4} className="w-full bg-base-950 border border-white/20 text-white text-sm p-2 focus:outline-none focus:border-white/60" />
                  {p.hashtags.length > 0 && <p className="text-xs text-white/70 mt-1">{p.hashtags.join(" ")}</p>}
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button onClick={() => act("requeue", [p.id], text)} className="px-3 py-1.5 text-sm bg-brand-600 text-white hover:bg-brand-500">Save and requeue</button>
                    <button onClick={() => act("clean", [p.id], text)} className="px-3 py-1.5 text-sm border border-white/25 text-white hover:bg-white/10">Save only</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
