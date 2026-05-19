"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function VerifyButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function verify() {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch(`/api/admin/destinations/${id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: true }),
      });
      const data = await res.json();
      setResult(data);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const color = result.trustScore >= 70 ? "text-emerald-400" : result.trustScore >= 50 ? "text-yellow-400" : "text-red-400";
    return <span className={`text-xs ${color} font-mono`}>Trust: {result.trustScore}</span>;
  }

  return (
    <button onClick={verify} disabled={busy} className="text-xs px-3 py-1.5 border border-emerald-400/40 text-emerald-400 rounded hover:bg-emerald-400/10 disabled:opacity-50">
      {busy ? "Verifying…" : "Re-verify"}
    </button>
  );
}
