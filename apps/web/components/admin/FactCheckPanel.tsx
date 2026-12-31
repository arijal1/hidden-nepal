"use client";

import { useState } from "react";

type Claim = { claim: string; status: "supported" | "unsupported" | "contradicted"; note: string };
export type FactState = { checked: boolean; ok: boolean; override: boolean };

/** Runs the fact-check and reports whether publishing is allowed (ok, or the admin explicitly overrides). */
export function FactCheckPanel({
  slug,
  entityType = "destination",
  texts,
  onChange,
}: {
  slug: string;
  entityType?: "destination" | "trek" | "festival" | "adventure";
  texts: string[];
  onChange: (allowed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ ok: boolean; claims: Claim[]; flaggedTokens: string[] } | null>(null);
  const [override, setOverride] = useState(false);

  async function run() {
    setBusy(true); setErr(""); setRes(null); setOverride(false); onChange(false);
    try {
      const r = await fetch("/api/admin/social/fact-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, entityType, texts }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Fact-check failed");
      setRes(j); onChange(j.ok);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  const bad = res?.claims.filter((c) => c.status !== "supported") ?? [];
  return (
    <div className="space-y-2 rounded-lg border border-white/10 p-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={run} disabled={busy || !texts.some((t) => t.trim())} className="rounded border border-white/20 px-3 py-1 hover:bg-white/[0.06] disabled:opacity-50">{busy ? "Checking…" : "Fact-check against the page"}</button>
        {res && (res.ok ? <span className="text-emerald-400">✓ All claims supported. Publishing unlocked.</span> : <span className="text-amber-400">{bad.length} claim(s) and {res.flaggedTokens.length} number/name(s) need a look.</span>)}
        {!res && <span className="text-white/70">Required before publishing.</span>}
      </div>
      {err && <p className="text-red-400">{err}</p>}
      {res && bad.map((c, i) => (
        <p key={i} className={c.status === "contradicted" ? "text-red-400" : "text-amber-400"}>
          {c.status === "contradicted" ? "✗ Contradicts page" : "? Not on the page"}: “{c.claim}” — <span className="text-white/75">{c.note}</span>
        </p>
      ))}
      {res && res.flaggedTokens.length > 0 && <p className="text-amber-400">Numbers/names not found in the page: {res.flaggedTokens.join(", ")}</p>}
      {res && !res.ok && (
        <label className="flex items-center gap-2 text-white/60">
          <input type="checkbox" checked={override} onChange={(e) => { setOverride(e.target.checked); onChange(e.target.checked); }} />
          I checked these myself and want to publish anyway
        </label>
      )}
    </div>
  );
}
