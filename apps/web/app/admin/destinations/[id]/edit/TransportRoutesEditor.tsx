"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

const TYPES = ["flight", "bus", "jeep", "trek", "walk", "boat", "cable_car"];
const ROAD_CONDITIONS = ["", "excellent", "good", "fair", "poor", "seasonal_only"];

type Route = {
  id?: string;
  from_location: string;
  transport_type: string;
  duration_hours?: number | null;
  cost_min_npr?: number | null;
  cost_max_npr?: number | null;
  description?: string | null;
  road_condition?: string | null;
  notes?: string | null;
  is_recommended?: boolean;
  sort_order?: number;
  _isNew?: boolean;
};

export function TransportRoutesEditor({ destinationId }: { destinationId: string }) {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const r = await fetch(`/api/admin/destinations/${destinationId}/transport`);
    const data = await r.json();
    setRoutes(data.routes ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function addNew() {
    setRoutes([...routes, {
      from_location: "",
      transport_type: "bus",
      is_recommended: false,
      sort_order: routes.length,
      _isNew: true,
    }]);
  }

  function updateField(idx: number, key: keyof Route, val: any) {
    const next = [...routes];
    (next[idx] as any)[key] = val;
    setRoutes(next);
  }

  async function saveRoute(idx: number) {
    const r = routes[idx];
    const body = {
      fromLocation: r.from_location,
      transportType: r.transport_type,
      durationHours: r.duration_hours,
      costMinNpr: r.cost_min_npr,
      costMaxNpr: r.cost_max_npr,
      description: r.description,
      roadCondition: r.road_condition,
      notes: r.notes,
      isRecommended: r.is_recommended,
      sortOrder: r.sort_order,
    };

    if (r._isNew) {
      const res = await fetch(`/api/admin/destinations/${destinationId}/transport`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Route added");
        load();
      } else {
        toast.error(data.error ?? "Failed");
      }
    } else if (r.id) {
      const res = await fetch(`/api/admin/transport-routes/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) toast.success("Route updated");
      else toast.error(data.error ?? "Failed");
    }
  }

  async function deleteRoute(idx: number) {
    const r = routes[idx];
    if (r._isNew) {
      setRoutes(routes.filter((_, i) => i !== idx));
      return;
    }
    if (!r.id) return;
    if (!confirm("Delete this transport route?")) return;
    const res = await fetch(`/api/admin/transport-routes/${r.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      toast.success("Route deleted");
      setRoutes(routes.filter((_, i) => i !== idx));
    } else {
      toast.error(data.error ?? "Failed");
    }
  }

  if (loading) return <p className="text-white/45 text-sm">Loading transport routes...</p>;

  return (
    <div className="space-y-3">
      {routes.map((r, idx) => (
        <div key={r.id ?? `new-${idx}`} className="bg-white/[0.03] border border-white/[0.08] rounded-lg p-4 space-y-2">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <div>
              <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">From</label>
              <input
                type="text"
                value={r.from_location}
                onChange={(e) => updateField(idx, "from_location", e.target.value)}
                placeholder="Kathmandu"
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Type</label>
              <select
                value={r.transport_type}
                onChange={(e) => updateField(idx, "transport_type", e.target.value)}
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
              >
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Duration (hrs)</label>
              <input
                type="number"
                step="0.5"
                value={r.duration_hours ?? ""}
                onChange={(e) => updateField(idx, "duration_hours", e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="8"
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <div>
              <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Cost min (NPR)</label>
              <input
                type="number"
                value={r.cost_min_npr ?? ""}
                onChange={(e) => updateField(idx, "cost_min_npr", e.target.value ? parseInt(e.target.value) : null)}
                placeholder="800"
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none font-mono"
              />
            </div>
            <div>
              <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Cost max (NPR)</label>
              <input
                type="number"
                value={r.cost_max_npr ?? ""}
                onChange={(e) => updateField(idx, "cost_max_npr", e.target.value ? parseInt(e.target.value) : null)}
                placeholder="1500"
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none font-mono"
              />
            </div>
            <div>
              <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Road condition</label>
              <select
                value={r.road_condition ?? ""}
                onChange={(e) => updateField(idx, "road_condition", e.target.value || null)}
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
              >
                {ROAD_CONDITIONS.map(c => <option key={c} value={c}>{c || "—"}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Description</label>
            <input
              type="text"
              value={r.description ?? ""}
              onChange={(e) => updateField(idx, "description", e.target.value)}
              placeholder="Brief description of this route"
              className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
            />
          </div>
          <div>
            <label className="text-white/45 text-[10px] font-mono uppercase tracking-wider block mb-1">Notes (optional)</label>
            <textarea
              value={r.notes ?? ""}
              onChange={(e) => updateField(idx, "notes", e.target.value)}
              rows={2}
              placeholder="Additional tips, e.g. 'Book in advance for peak season'"
              className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
            />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
            <label className="flex items-center gap-2 text-white/65 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={!!r.is_recommended}
                onChange={(e) => updateField(idx, "is_recommended", e.target.checked)}
                className="accent-brand-500"
              />
              ★ Recommended
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => saveRoute(idx)}
                className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium px-3 py-1.5 rounded"
              >
                {r._isNew ? "Save new" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => deleteRoute(idx)}
                className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs font-medium px-3 py-1.5 rounded"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addNew}
        className="w-full bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 border border-brand-500/30 border-dashed text-sm py-3 rounded-lg"
      >
        + Add transport route
      </button>

      {routes.length === 0 && (
        <p className="text-white/35 text-xs text-center">No transport routes yet. Add the first one above.</p>
      )}
    </div>
  );
}
