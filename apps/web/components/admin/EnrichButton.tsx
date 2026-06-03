"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function EnrichButton({ id, name, resource = "destinations" }: { id: string; name: string; resource?: "destinations" | "treks" | "adventures" | "festivals" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Destinations uses /enrich, others use /enrich-content
  const endpoint = resource === "destinations"
    ? `/api/admin/destinations/${id}/enrich`
    : `/api/admin/${resource}/${id}/enrich-content`;

  async function run() {
    setBusy(true);
    setErr(null);
    setDone(null);
    try {
      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error ?? data.message ?? "Failed");
      const filled = data.filled ?? data.updatedFields ?? [];
      setDone(`Filled: ${filled.join(", ").slice(0, 60)}`);
      router.refresh();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) return <span className="text-emerald-400 text-xs">{done}</span>;
  if (err) return <span className="text-red-400 text-xs" title={err}>✗ {err.slice(0, 30)}</span>;
  return (
    <button onClick={run} disabled={busy} className="text-xs px-3 py-1.5 border border-brand-500/40 text-brand-400 rounded hover:bg-brand-500/10 disabled:opacity-50">
      {busy ? "Filling..." : "Fill missing"}
    </button>
  );
}
