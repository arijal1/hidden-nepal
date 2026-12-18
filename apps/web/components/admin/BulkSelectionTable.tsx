"use client";

import { useState, createContext, useContext, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type Resource = "destinations" | "treks" | "adventures" | "festivals";

const Ctx = createContext<{
  selected: Set<string>;
  toggle: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clear: () => void;
} | null>(null);

export function useBulkSelection() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBulkSelection must be inside BulkSelectionProvider");
  return ctx;
}

export function BulkSelectionProvider({ children, resource, allIds }: { children: ReactNode; resource: Resource; allIds: string[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  const selectAll = (ids: string[]) => setSelected(new Set(ids));
  const clear = () => setSelected(new Set());

  return (
    <Ctx.Provider value={{ selected, toggle, selectAll, clear }}>
      {children}
      <BulkActionsBar resource={resource} allIds={allIds} />
    </Ctx.Provider>
  );
}

export function BulkCheckbox({ id }: { id: string }) {
  const { selected, toggle } = useBulkSelection();
  return (
    <input
      type="checkbox"
      checked={selected.has(id)}
      onChange={() => toggle(id)}
      onClick={(e) => e.stopPropagation()}
      className="accent-brand-500 w-4 h-4 cursor-pointer"
    />
  );
}

export function BulkSelectAll({ allIds }: { allIds: string[] }) {
  const { selected, selectAll, clear } = useBulkSelection();
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id));
  return (
    <input
      type="checkbox"
      checked={allSelected}
      onChange={() => (allSelected ? clear() : selectAll(allIds))}
      className="accent-brand-500 w-4 h-4 cursor-pointer"
    />
  );
}

function BulkActionsBar({ resource, allIds }: { resource: Resource; allIds: string[] }) {
  const { selected, clear } = useBulkSelection();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const count = selected.size;

  if (count === 0) return null;

  async function dispatch(action: string, label: string, confirmMsg?: string) {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resource, action, ids: Array.from(selected) }),
      });
      const data = await r.json();
      if (data.success) {
        toast.success(`${label} ${data.count} ${resource}`);
        clear();
        router.refresh();
      } else {
        toast.error(data.error ?? "Failed");
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  const supportsFeature = resource === "destinations" || resource === "adventures";

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-base-900/95 backdrop-blur-xl border border-brand-500/30 shadow-2xl rounded-xl px-4 py-3 flex items-center gap-3 animate-in slide-in-from-bottom-4 duration-200">
      <span className="text-brand-400 font-mono text-sm">{count} selected</span>
      <div className="h-5 w-px bg-white/[0.1]" />
      <button
        onClick={() => dispatch("publish", "Published")}
        disabled={busy}
        className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-medium px-3 py-1.5 rounded disabled:opacity-50"
      >
        ✓ Publish
      </button>
      <button
        onClick={() => dispatch("unpublish", "Unpublished")}
        disabled={busy}
        className="bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs font-medium px-3 py-1.5 rounded disabled:opacity-50"
      >
        Unpublish
      </button>
      {supportsFeature && (
        <button
          onClick={() => dispatch("feature", "Featured")}
          disabled={busy}
          className="bg-gold-500/15 hover:bg-gold-500/25 text-gold-400 border border-gold-500/30 text-xs font-medium px-3 py-1.5 rounded disabled:opacity-50"
        >
          ★ Feature
        </button>
      )}
      <button
        onClick={() => dispatch("delete", "Deleted", `Delete ${count} ${resource}? This cannot be undone.`)}
        disabled={busy}
        className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs font-medium px-3 py-1.5 rounded disabled:opacity-50"
      >
        🗑 Delete
      </button>
      <div className="h-5 w-px bg-white/[0.1]" />
      <button
        onClick={clear}
        className="text-white/70 hover:text-white/70 text-xs"
      >
        Clear
      </button>
    </div>
  );
}
