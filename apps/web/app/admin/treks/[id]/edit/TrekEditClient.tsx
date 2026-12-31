"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const DIFFICULTIES = ["easy", "moderate", "challenging", "strenuous", "extreme"];
const SEASONS = ["spring", "summer", "monsoon", "autumn", "winter"];

export function TrekEditClient({ trek }: { trek: any }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [enrichingContent, setEnrichingContent] = useState(false);

  const [form, setForm] = useState({
    name: trek.name ?? "",
    slug: trek.slug ?? "",
    description: trek.description ?? "",
    difficulty: trek.difficulty ?? "moderate",
    duration_days: trek.duration_days?.toString() ?? "",
    distance_km: trek.distance_km?.toString() ?? "",
    max_elevation_m: trek.max_elevation_m?.toString() ?? "",
    start_point: trek.start_point ?? "",
    end_point: trek.end_point ?? "",
    permit_required: trek.permit_required ?? false,
    permit_info: trek.permit_info ?? "",
    permit_cost_usd: trek.permit_cost_usd?.toString() ?? "",
    is_published: trek.is_published ?? false,
    cover_image_url: trek.cover_image_url ?? "",
    gallery_urls: trek.gallery_urls ?? [],
    best_season: trek.best_season ?? [],
    highlights: trek.highlights ?? [],
    packing_list: trek.packing_list ?? [],
    emergency_contacts: Array.isArray(trek.emergency_contacts) ? trek.emergency_contacts : [],
  });

  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));
  const toggleSeason = (s: string) =>
    set("best_season", form.best_season.includes(s) ? form.best_season.filter((x: string) => x !== s) : [...form.best_season, s]);

  async function save() {
    setBusy(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description,
        difficulty: form.difficulty,
        duration_days: form.duration_days ? parseInt(form.duration_days) : null,
        distance_km: form.distance_km ? parseFloat(form.distance_km) : null,
        max_elevation_m: form.max_elevation_m ? parseInt(form.max_elevation_m) : null,
        start_point: form.start_point || null,
        end_point: form.end_point || null,
        permit_required: form.permit_required,
        permit_info: form.permit_info || null,
        permit_cost_usd: form.permit_cost_usd ? parseInt(form.permit_cost_usd) : null,
        is_published: form.is_published,
        cover_image_url: form.cover_image_url || null,
        gallery_urls: form.gallery_urls,
        best_season: form.best_season,
        highlights: form.highlights.filter((h: string) => h && h.trim()),
        packing_list: form.packing_list.filter((p: string) => p && p.trim()),
        emergency_contacts: form.emergency_contacts.filter((c: any) => c && (c.name || c.phone)),
      };
      const r = await fetch(`/api/admin/treks/${trek.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (data.success) {
        toast.success("Saved");
        router.refresh();
      } else {
        toast.error(data.error ?? "Save failed");
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function enrichPhotos() {
    setEnriching(true);
    try {
      const r = await fetch(`/api/admin/treks/${trek.id}/enrich-photos`, { method: "POST" });
      const data = await r.json();
      if (data.success) {
        toast.success(`Found ${data.added ?? 0} photos`);
        router.refresh();
      } else {
        toast.error(data.error ?? "Failed");
      }
    } finally {
      setEnriching(false);
    }
  }

  async function enrichContent(force: boolean = false) {
    setEnrichingContent(true);
    try {
      const url = `/api/admin/treks/${trek.id}/enrich-content${force ? "?force=true" : ""}`;
      const r = await fetch(url, { method: "POST" });
      const data = await r.json();
      if (data.success) {
        toast.success(`Enriched: ${data.updatedFields.join(", ")}`);
        setTimeout(() => router.refresh(), 800);
      } else {
        toast.error(data.message ?? data.error ?? "Failed");
      }
    } finally {
      setEnrichingContent(false);
    }
  }

  return (
    <div className="min-h-screen bg-base-950 px-5 py-10">
      <div className="max-w-[1200px] mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2">Edit Trek</p>
            <h1 className="text-white font-display text-3xl">{trek.name}</h1>
          </div>
          <button
            onClick={save}
            disabled={busy}
            className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-6 py-2.5 rounded-md disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save Changes"}
          </button>
        </header>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* Left col: main content */}
          <div className="lg:col-span-2 space-y-5">
            {/* Basics */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Basics</h3>
              <Input label="Name" value={form.name} onChange={(v) => set("name", v)} />
              <Input label="Slug (URL)" value={form.slug} onChange={(v) => set("slug", v)} />
              <Textarea label={`Description (${form.description.length} chars)`} value={form.description} onChange={(v) => set("description", v)} rows={8} />
            </div>

            {/* Stats */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Trek Stats</h3>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Duration (days)" value={form.duration_days} onChange={(v) => set("duration_days", v)} type="number" />
                <Input label="Distance (km)" value={form.distance_km} onChange={(v) => set("distance_km", v)} type="number" />
                <Input label="Max elev (m)" value={form.max_elevation_m} onChange={(v) => set("max_elevation_m", v)} type="number" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Start point" value={form.start_point} onChange={(v) => set("start_point", v)} placeholder="e.g. Lukla" />
                <Input label="End point" value={form.end_point} onChange={(v) => set("end_point", v)} placeholder="e.g. Lukla" />
              </div>
              <Select label="Difficulty" value={form.difficulty} options={DIFFICULTIES} onChange={(v) => set("difficulty", v)} />
            </div>

            {/* Permits */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">🎫 Permits</h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.permit_required} onChange={(e) => set("permit_required", e.target.checked)} className="accent-brand-500" />
                <span className="text-white/75 text-sm">Permit required</span>
              </label>
              {form.permit_required && (
                <>
                  <Input label="Permit cost (USD)" value={form.permit_cost_usd} onChange={(v) => set("permit_cost_usd", v)} type="number" placeholder="30" />
                  <Textarea label="Permit info" value={form.permit_info} onChange={(v) => set("permit_info", v)} rows={3} placeholder="e.g. TIMS card + Sagarmatha National Park permit required" />
                </>
              )}
            </div>

            {/* Highlights */}
            <ArrayEditor
              title="✨ Highlights"
              hint="Short phrases shown on the trek page"
              items={form.highlights}
              onChange={(items) => set("highlights", items)}
            />

            {/* Packing list */}
            <ArrayEditor
              title="🎒 Packing List"
              hint="Recommended items for this trek"
              items={form.packing_list}
              onChange={(items) => set("packing_list", items)}
            />

            {/* Emergency contacts */}
            <div className="glass-card p-5 space-y-2">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">🚨 Emergency Contacts</h3>
              <p className="text-white/65 text-[10px]">Local contacts trekkers can reach in emergencies.</p>
              {form.emergency_contacts.map((c: any, i: number) => (
                <div key={i} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Name (e.g. Lukla Rescue Center)"
                    value={c.name ?? ""}
                    onChange={(e) => {
                      const next = [...form.emergency_contacts];
                      next[i] = { ...next[i], name: e.target.value };
                      set("emergency_contacts", next);
                    }}
                    className="col-span-5 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Phone"
                    value={c.phone ?? ""}
                    onChange={(e) => {
                      const next = [...form.emergency_contacts];
                      next[i] = { ...next[i], phone: e.target.value };
                      set("emergency_contacts", next);
                    }}
                    className="col-span-3 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Notes (optional)"
                    value={c.notes ?? ""}
                    onChange={(e) => {
                      const next = [...form.emergency_contacts];
                      next[i] = { ...next[i], notes: e.target.value };
                      set("emergency_contacts", next);
                    }}
                    className="col-span-3 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => set("emergency_contacts", form.emergency_contacts.filter((_: any, ix: number) => ix !== i))}
                    className="col-span-1 bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs rounded"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => set("emergency_contacts", [...form.emergency_contacts, { name: "", phone: "", notes: "" }])}
                className="w-full bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs py-2 rounded"
              >
                + Add emergency contact
              </button>
            </div>
          </div>

          {/* Right col: sidebar */}
          <div className="space-y-5">
            {/* Cover image */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Cover image</h3>
              {form.cover_image_url && (
                <img src={form.cover_image_url} alt="" className="w-full aspect-video object-cover rounded" />
              )}
              <Input label="Cover image URL" value={form.cover_image_url} onChange={(v) => set("cover_image_url", v)} />
              <button
                type="button"
                onClick={enrichPhotos}
                disabled={enriching}
                className="w-full bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 border border-brand-500/30 text-xs py-2.5 rounded disabled:opacity-50"
              >
                {enriching ? "Fetching..." : "✨ Enrich photos from Wikipedia"}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => enrichContent(false)}
                  disabled={enrichingContent}
                  className="flex-1 bg-purple-500/15 hover:bg-purple-500/25 text-purple-400 border border-purple-500/30 text-xs py-2.5 rounded disabled:opacity-50"
                >
                  {enrichingContent ? "Writing..." : "🪄 Enrich content with AI"}
                </button>
                <button
                  type="button"
                  onClick={() => enrichContent(true)}
                  disabled={enrichingContent}
                  title="Overwrite all"
                  className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-400/70 border border-purple-500/20 text-xs px-3 rounded disabled:opacity-50"
                >
                  ↻ Force
                </button>
              </div>
            </div>

            {/* Status */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Status</h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_published} onChange={(e) => set("is_published", e.target.checked)} className="accent-brand-500" />
                <span className="text-white/75 text-sm">Published (live on site)</span>
              </label>
            </div>

            {/* Best season */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Best Season</h3>
              <div className="flex flex-wrap gap-2">
                {SEASONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSeason(s)}
                    className={`px-3 py-1 rounded text-xs capitalize ${form.best_season.includes(s) ? "bg-brand-500/15 text-brand-400 border border-brand-500/30" : "bg-white/[0.04] text-white/75 border border-white/[0.08]"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Gallery */}
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Gallery ({form.gallery_urls.length})</h3>
              {form.gallery_urls.length > 0 && (
                <div className="grid grid-cols-3 gap-1">
                  {form.gallery_urls.map((url: string, i: number) => (
                    <div key={i} className="relative group">
                      <img src={url} alt="" className="w-full aspect-square object-cover rounded" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all rounded flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => set("cover_image_url", url)}
                          className="bg-emerald-500/80 hover:bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded"
                        >
                          Set cover
                        </button>
                        <button
                          type="button"
                          onClick={() => set("gallery_urls", form.gallery_urls.filter((_: any, ix: number) => ix !== i))}
                          className="bg-red-500/80 hover:bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <input
                type="text"
                placeholder="Paste image URL + press Enter"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const v = (e.target as HTMLInputElement).value.trim();
                    if (v) {
                      set("gallery_urls", [...form.gallery_urls, v]);
                      (e.target as HTMLInputElement).value = "";
                    }
                  }
                }}
                className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="text-white/70 text-[10px] font-mono uppercase tracking-wider block mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none"
      />
    </div>
  );
}

function Textarea({ label, value, onChange, rows = 4, placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <div>
      <label className="text-white/70 text-[10px] font-mono uppercase tracking-wider block mb-1">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none resize-y"
      />
    </div>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-white/70 text-[10px] font-mono uppercase tracking-wider block mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none capitalize"
      >
        {options.map((o: string) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function ArrayEditor({ title, hint, items, onChange }: { title: string; hint?: string; items: string[]; onChange: (items: string[]) => void }) {
  return (
    <div className="glass-card p-5 space-y-2">
      <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">{title}</h3>
      {hint && <p className="text-white/65 text-[10px]">{hint}</p>}
      {items.map((it: string, i: number) => (
        <div key={i} className="flex gap-2">
          <input
            type="text"
            value={it}
            onChange={(e) => {
              const next = [...items];
              next[i] = e.target.value;
              onChange(next);
            }}
            className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_: any, ix: number) => ix !== i))}
            className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs px-2 rounded"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className="w-full bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs py-2 rounded"
      >
        + Add
      </button>
    </div>
  );
}
