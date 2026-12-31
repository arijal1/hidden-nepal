"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const SEASONS = ["spring", "summer", "monsoon", "autumn", "winter"];
const FESTIVAL_TYPES = ["", "religious", "cultural", "agricultural", "national", "jatra", "regional"];
const PROVINCES = ["", "Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];

export function FestivalEditClient({ festival }: { festival: any }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [enrichingContent, setEnrichingContent] = useState(false);

  const [form, setForm] = useState({
    name: festival.name ?? "",
    name_nepali: festival.name_nepali ?? "",
    slug: festival.slug ?? "",
    festival_type: festival.festival_type ?? "",
    season: festival.season ?? "",
    is_jatra: festival.is_jatra ?? false,
    is_kathmandu_valley: festival.is_kathmandu_valley ?? false,
    importance_rank: festival.importance_rank?.toString() ?? "",
    start_date: festival.start_date ?? "",
    end_date: festival.end_date ?? "",
    lunar_calendar: festival.lunar_calendar ?? "",
    year: festival.year?.toString() ?? "",
    primary_region: festival.primary_region ?? "",
    cities: festival.cities ?? [],
    tagline: festival.tagline ?? "",
    description: festival.description ?? "",
    full_story: festival.full_story ?? "",
    cultural_notes: festival.cultural_notes ?? "",
    tourist_intents: festival.tourist_intents ?? [],
    best_for: festival.best_for ?? [],
    etiquette_dos: festival.etiquette_dos ?? [],
    etiquette_donts: festival.etiquette_donts ?? [],
    cover_image_url: festival.cover_image_url ?? "",
    gallery_urls: festival.gallery_urls ?? [],
    seo_title: festival.seo_title ?? "",
    seo_description: festival.seo_description ?? "",
    is_published: festival.is_published ?? false,
  });

  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    try {
      const payload: any = {
        ...form,
        importance_rank: form.importance_rank ? parseInt(form.importance_rank) : null,
        year: form.year ? parseInt(form.year) : null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        cities: form.cities.filter((c: string) => c?.trim()),
        tourist_intents: form.tourist_intents.filter((c: string) => c?.trim()),
        best_for: form.best_for.filter((c: string) => c?.trim()),
        etiquette_dos: form.etiquette_dos.filter((c: string) => c?.trim()),
        etiquette_donts: form.etiquette_donts.filter((c: string) => c?.trim()),
      };
      const r = await fetch(`/api/admin/festivals/${festival.id}`, {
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
      const r = await fetch(`/api/admin/festivals/${festival.id}/enrich-photos`, { method: "POST" });
      const data = await r.json();
      if (data.success) {
        toast.success(`Found ${data.added ?? 0} photos`);
        router.refresh();
      } else {
        toast.error(data.message ?? data.error ?? "Failed");
      }
    } finally {
      setEnriching(false);
    }
  }

  async function enrichContent(force: boolean = false) {
    setEnrichingContent(true);
    try {
      const url = `/api/admin/festivals/${festival.id}/enrich-content${force ? "?force=true" : ""}`;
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
            <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2">Edit Festival</p>
            <h1 className="text-white font-display text-3xl">{festival.name}</h1>
          </div>
          <button onClick={save} disabled={busy} className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-6 py-2.5 rounded-md disabled:opacity-50">
            {busy ? "Saving..." : "Save Changes"}
          </button>
        </header>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* LEFT: main content */}
          <div className="lg:col-span-2 space-y-5">
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Basics</h3>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Name (English)" value={form.name} onChange={(v) => set("name", v)} />
                <Input label="Name (Nepali)" value={form.name_nepali} onChange={(v) => set("name_nepali", v)} placeholder="दशैं" />
              </div>
              <Input label="Slug" value={form.slug} onChange={(v) => set("slug", v)} />
              <Input label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} placeholder="One-line essence of the festival" />
              <Textarea label={`Description (${form.description.length} chars)`} value={form.description} onChange={(v) => set("description", v)} rows={5} />
              <Textarea label={`Full Story (${form.full_story.length} chars)`} value={form.full_story} onChange={(v) => set("full_story", v)} rows={10} placeholder="Mythology, history, what happens during the festival" />
              <Textarea label={`Cultural Notes (${form.cultural_notes.length} chars)`} value={form.cultural_notes} onChange={(v) => set("cultural_notes", v)} rows={5} placeholder="Why this matters, social context" />
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">📅 Classification</h3>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Type" value={form.festival_type} options={FESTIVAL_TYPES} onChange={(v) => set("festival_type", v)} />
                <Select label="Season" value={form.season} options={["", ...SEASONS]} onChange={(v) => set("season", v)} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Start date" value={form.start_date} onChange={(v) => set("start_date", v)} type="date" />
                <Input label="End date" value={form.end_date} onChange={(v) => set("end_date", v)} type="date" />
                <Input label="Year" value={form.year} onChange={(v) => set("year", v)} type="number" placeholder="2026" />
              </div>
              <Input label="Lunar/Bikram Sambat date" value={form.lunar_calendar} onChange={(v) => set("lunar_calendar", v)} placeholder="e.g. Ashwin 1 - Ashwin 15, 2082 BS" />
              <Input label="Importance rank (lower = more important)" value={form.importance_rank} onChange={(v) => set("importance_rank", v)} type="number" />
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_jatra} onChange={(e) => set("is_jatra", e.target.checked)} className="accent-brand-500" />
                  <span className="text-white/75 text-sm">Is a Jatra</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_kathmandu_valley} onChange={(e) => set("is_kathmandu_valley", e.target.checked)} className="accent-brand-500" />
                  <span className="text-white/75 text-sm">Kathmandu Valley only</span>
                </label>
              </div>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">📍 Where</h3>
              <Select label="Primary region" value={form.primary_region} options={PROVINCES} onChange={(v) => set("primary_region", v)} />
            </div>
            <ArrayEditor title="🏙 Cities" hint="Cities where this festival is celebrated" items={form.cities} onChange={(v) => set("cities", v)} />

            <ArrayEditor title="🎯 Tourist Intents" hint="What kind of traveler this festival suits" items={form.tourist_intents} onChange={(v) => set("tourist_intents", v)} />
            <ArrayEditor title="✨ Best For" hint="What experiences this offers (photography, ritual, etc.)" items={form.best_for} onChange={(v) => set("best_for", v)} />
            <ArrayEditor title="✓ Etiquette: Do's" hint="What visitors should do" items={form.etiquette_dos} onChange={(v) => set("etiquette_dos", v)} />
            <ArrayEditor title="✗ Etiquette: Don'ts" hint="What visitors should avoid" items={form.etiquette_donts} onChange={(v) => set("etiquette_donts", v)} />
          </div>

          {/* RIGHT */}
          <div className="space-y-5">
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Cover Image</h3>
              {form.cover_image_url && <img src={form.cover_image_url} alt="" className="w-full aspect-video object-cover rounded" />}
              <Input label="Cover URL" value={form.cover_image_url} onChange={(v) => set("cover_image_url", v)} />
              <button type="button" onClick={enrichPhotos} disabled={enriching} className="w-full bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 border border-brand-500/30 text-xs py-2.5 rounded disabled:opacity-50">
                {enriching ? "Fetching..." : "✨ Enrich photos from Wikipedia"}
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={() => enrichContent(false)} disabled={enrichingContent} className="flex-1 bg-purple-500/15 hover:bg-purple-500/25 text-purple-400 border border-purple-500/30 text-xs py-2.5 rounded disabled:opacity-50">
                  {enrichingContent ? "Writing..." : "🪄 Enrich content with AI"}
                </button>
                <button type="button" onClick={() => enrichContent(true)} disabled={enrichingContent} title="Overwrite all" className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-400/70 border border-purple-500/20 text-xs px-3 rounded disabled:opacity-50">
                  ↻
                </button>
              </div>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Status</h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_published} onChange={(e) => set("is_published", e.target.checked)} className="accent-brand-500" />
                <span className="text-white/75 text-sm">Published (live on site)</span>
              </label>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Gallery ({form.gallery_urls.length})</h3>
              {form.gallery_urls.length > 0 && (
                <div className="grid grid-cols-3 gap-1">
                  {form.gallery_urls.map((url: string, i: number) => (
                    <div key={i} className="relative group">
                      <img src={url} alt="" className="w-full aspect-square object-cover rounded" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all rounded flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                        <button type="button" onClick={() => set("cover_image_url", url)} className="bg-emerald-500/80 hover:bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded">cover</button>
                        <button type="button" onClick={() => set("gallery_urls", form.gallery_urls.filter((_: any, ix: number) => ix !== i))} className="bg-red-500/80 hover:bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <input type="text" placeholder="Paste image URL + Enter" onKeyDown={(e) => { if (e.key === "Enter") { const v = (e.target as HTMLInputElement).value.trim(); if (v) { set("gallery_urls", [...form.gallery_urls, v]); (e.target as HTMLInputElement).value = ""; } } }} className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none" />
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">SEO</h3>
              <Input label="SEO Title" value={form.seo_title} onChange={(v) => set("seo_title", v)} />
              <Textarea label={`SEO Description (${form.seo_description.length} chars)`} value={form.seo_description} onChange={(v) => set("seo_description", v)} rows={3} />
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
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none" />
    </div>
  );
}
function Textarea({ label, value, onChange, rows = 4, placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <div>
      <label className="text-white/70 text-[10px] font-mono uppercase tracking-wider block mb-1">{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none resize-y" />
    </div>
  );
}
function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-white/70 text-[10px] font-mono uppercase tracking-wider block mb-1">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none capitalize">
        {options.map((o: string) => <option key={o} value={o}>{o || "—"}</option>)}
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
          <input type="text" value={it} onChange={(e) => { const next = [...items]; next[i] = e.target.value; onChange(next); }} className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none" />
          <button type="button" onClick={() => onChange(items.filter((_: any, ix: number) => ix !== i))} className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs px-2 rounded">✕</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ""])} className="w-full bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs py-2 rounded">+ Add</button>
    </div>
  );
}
