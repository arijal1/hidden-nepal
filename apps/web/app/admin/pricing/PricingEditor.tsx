"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORY_LABELS: Record<string, string> = {
  style: "Travel styles",
  region: "Regions",
  season: "Seasons",
  flight: "Internal flights",
  trek: "Trek packages",
  activity: "Activities",
};

export function PricingEditor({ pricesByCategory }: { pricesByCategory: Record<string, any[]> }) {
  return (
    <div className="space-y-6">
      {Object.entries(pricesByCategory).map(([category, items]) => (
        <div key={category}>
          <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-3">{CATEGORY_LABELS[category] ?? category}</h2>
          <div className="bg-base-900 border border-white/[0.08] rounded-xl overflow-hidden">
            {items.map((item: any) => <Row key={item.id} item={item} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function Row({ item }: { item: any }) {
  const router = useRouter();
  const [data, setData] = useState(item.data);
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const fields = Object.keys(data);

  function update(key: string, value: any) {
    setData({ ...data, [key]: value });
  }

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/pricing/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      if (res.ok) {
        setSavedAt(new Date().toLocaleTimeString("en-US"));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const lastUpdate = item.last_updated_at ? new Date(item.last_updated_at) : null;
  const isStale = lastUpdate ? (Date.now() - lastUpdate.getTime() > 60 * 24 * 60 * 60 * 1000) : false;

  return (
    <div className="p-4 border-b border-white/[0.04] last:border-0">
      <div className="flex items-start justify-between gap-4 mb-3 flex-wrap">
        <div>
          <p className="text-white font-medium">{item.name}</p>
          <p className="text-white/35 text-[10px] font-mono mt-0.5">{item.key}</p>
        </div>
        <div className="text-right">
          <p className={`text-[10px] font-mono ${isStale ? "text-yellow-400" : "text-white/30"}`}>
            {lastUpdate ? `Updated ${lastUpdate.toLocaleDateString("en-US")}` : "Never edited"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {fields.map((field) => (
          <div key={field}>
            <label className="text-white/40 text-[10px] font-mono uppercase tracking-wider mb-1 block">{field}</label>
            <input
              type={typeof data[field] === "number" ? "number" : "text"}
              value={data[field] ?? ""}
              onChange={(e) => update(field, typeof data[field] === "number" ? Number(e.target.value) : e.target.value)}
              className="w-full bg-white/[0.04] border border-white/[0.1] rounded px-2.5 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 mt-3">
        <button onClick={save} disabled={busy} className="text-xs px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded disabled:opacity-50">
          {busy ? "Saving…" : "Save"}
        </button>
        {savedAt && <span className="text-emerald-400 text-xs">✓ Saved at {savedAt}</span>}
      </div>
    </div>
  );
}
