"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CancelButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <button disabled={busy} onClick={async () => {
      if (!window.confirm("Cancel this scheduled post?")) return;
      setBusy(true);
      await fetch(`/api/admin/social/schedule?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      router.refresh(); setBusy(false);
    }} className="rounded border border-red-500/40 px-3 py-1 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-50">{busy ? "…" : "Cancel"}</button>
  );
}
