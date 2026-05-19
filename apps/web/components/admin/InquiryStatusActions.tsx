"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUSES = [
  { value: "new", label: "New", color: "border-blue-400/40 text-blue-400 hover:bg-blue-400/10" },
  { value: "contacted", label: "Contacted", color: "border-yellow-400/40 text-yellow-400 hover:bg-yellow-400/10" },
  { value: "quoted", label: "Quoted", color: "border-purple-400/40 text-purple-400 hover:bg-purple-400/10" },
  { value: "won", label: "Won 🎉", color: "border-emerald-400/40 text-emerald-400 hover:bg-emerald-400/10" },
  { value: "lost", label: "Lost", color: "border-red-400/40 text-red-400 hover:bg-red-400/10" },
  { value: "spam", label: "Spam", color: "border-white/20 text-white/40 hover:bg-white/[0.05]" },
];

export function InquiryStatusActions({ id, currentStatus }: { id: string; currentStatus: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function update(newStatus: string) {
    setBusy(true);
    try {
      await fetch(`/api/admin/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      router.refresh();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this inquiry permanently?")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative inline-block">
      <button onClick={() => setOpen(!open)} disabled={busy} className="text-xs px-3 py-1.5 border border-white/15 rounded text-white/80 hover:bg-white/[0.05] disabled:opacity-40">
        {busy ? "..." : "Update status ▾"}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 bg-base-900 border border-white/[0.12] rounded-lg p-1.5 shadow-xl z-10 min-w-[160px]">
          {STATUSES.filter(s => s.value !== currentStatus).map(s => (
            <button key={s.value} onClick={() => update(s.value)} className={`block w-full text-left text-xs px-3 py-1.5 rounded border mb-1 ${s.color}`}>
              {s.label}
            </button>
          ))}
          <button onClick={remove} className="block w-full text-left text-xs px-3 py-1.5 rounded text-red-400 hover:bg-red-400/10 mt-1 border-t border-white/[0.06] pt-2">
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
