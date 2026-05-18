"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CandidateStatusActions({ id, currentStatus }: { id: string; currentStatus: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function setStatus(newStatus: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fetch(`/api/admin/import-candidates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function doImport(publish: boolean) {
    setBusy(true);
    setMsg("Enriching & importing…");
    try {
      const res = await fetch(`/api/admin/import-candidates/${id}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publish }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(`✗ ${data.error}`);
      } else {
        setMsg(`✓ Imported as /${data.slug}`);
        router.refresh();
      }
    } catch (e: any) {
      setMsg(`✗ ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5 shrink-0 min-w-[140px]">
      {currentStatus !== "imported" && (
        <>
          <button onClick={() => doImport(true)} disabled={busy} className="text-xs px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded disabled:opacity-40 font-medium">
            {busy && msg?.startsWith("Enriching") ? "Importing…" : "Import & Publish"}
          </button>
          <button onClick={() => doImport(false)} disabled={busy} className="text-xs px-3 py-1.5 border border-brand-500/40 text-brand-400 rounded hover:bg-brand-500/10 disabled:opacity-40">
            Import as draft
          </button>
        </>
      )}
      {currentStatus !== "later" && currentStatus !== "imported" && (
        <button onClick={() => setStatus("later")} disabled={busy} className="text-xs px-3 py-1 border border-yellow-400/40 text-yellow-400 rounded hover:bg-yellow-400/10 disabled:opacity-40">
          Save for later
        </button>
      )}
      {currentStatus !== "rejected" && currentStatus !== "imported" && (
        <button onClick={() => setStatus("rejected")} disabled={busy} className="text-xs px-3 py-1 border border-red-400/40 text-red-400 rounded hover:bg-red-400/10 disabled:opacity-40">
          Reject
        </button>
      )}
      {msg && <p className={`text-[10px] mt-1 ${msg.startsWith("✓") ? "text-emerald-400" : msg.startsWith("✗") ? "text-red-400" : "text-white/50"}`}>{msg}</p>}
    </div>
  );
}
