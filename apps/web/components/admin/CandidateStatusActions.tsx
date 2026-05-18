"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CandidateStatusActions({ id, currentStatus }: { id: string; currentStatus: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function update(newStatus: string) {
    setBusy(true);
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

  return (
    <div className="flex flex-col gap-1.5 shrink-0">
      {currentStatus !== "later" && <button onClick={() => update("later")} disabled={busy} className="text-xs px-3 py-1 border border-yellow-400/40 text-yellow-400 rounded hover:bg-yellow-400/10 disabled:opacity-40">Save for later</button>}
      {currentStatus !== "rejected" && <button onClick={() => update("rejected")} disabled={busy} className="text-xs px-3 py-1 border border-red-400/40 text-red-400 rounded hover:bg-red-400/10 disabled:opacity-40">Reject</button>}
      {currentStatus === "pending" || currentStatus === "later" ? <button onClick={() => update("pending")} disabled={busy} className="text-xs px-3 py-1 border border-blue-400/40 text-blue-400 rounded hover:bg-blue-400/10 disabled:opacity-40">Mark pending</button> : null}
    </div>
  );
}
