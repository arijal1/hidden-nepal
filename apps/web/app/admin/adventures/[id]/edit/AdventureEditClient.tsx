"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const PROVINCES = ["Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];
const DIFFICULTIES = ["easy", "moderate", "challenging", "extreme"];
const SEASONS = ["spring", "summer", "monsoon", "autumn", "winter"];
const FITNESS_LEVELS = ["", "basic", "moderate", "high", "expert"];

export function AdventureEditClient({ adventure }: { adventure: any }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [enrichingContent, setEnrichingContent] = useState(false);

  const [form, setForm] = useState({
    // Basics
    name: adventure.name ?? "",
    slug: adventure.slug ?? "",
    type: adventure.type ?? "",
    tagline: adventure.tagline ?? "",
    description: adventure.description ?? "",
    // Location
    location_name: adventure.location_name ?? "",
    province: adventure.province ?? "",
    latitude: adventure.coordinates?.lat?.toString() ?? "",
    longitude: adventure.coordinates?.lng?.toString() ?? "",
    // Pricing
    price_from: adventure.price_from?.toString() ?? "",
    price_to: adventure.price_to?.toString() ?? "",
    currency: adventure.currency ?? "USD",
    price_note: adventure.price_note ?? "",
    // Logistics
    duration_hours: adventure.duration_hours?.toString() ?? "",
    duration_label: adventure.duration_label ?? "",
    difficulty: adventure.difficulty ?? "moderate",
    fitness_required: adventure.fitness_required ?? "",
    min_age: adventure.min_age?.toString() ?? "",
    group_size_min: adventure.group_size_min?.toString() ?? "",
    group_size_max: adventure.group_size_max?.toString() ?? "",
    best_season: adventure.best_season ?? [],
    // Operator
    operator_name: adventure.operator_name ?? "",
    operator_phone: adventure.operator_phone ?? "",
    operator_email: adventure.operator_email ?? "",
    operator_website: adventure.operator_website ?? "",
    affiliate_url: adventure.affiliate_url ?? "",
    // Content arrays
    highlights: adventure.highlights ?? [],
    warnings: adventure.warnings ?? [],
    whats_included: adventure.whats_included ?? [],
    whats_excluded: adventure.whats_excluded ?? [],
    what_to_bring: adventure.what_to_bring ?? [],
    // Media
    cover_image_url: adventure.cover_image_url ?? "",
    gallery_urls: adventure.gallery_urls ?? [],
    video_url: adventure.video_url ?? "",
    // Flags
    is_published: adventure.is_published ?? false,
    is_featured: adventure.is_featured ?? false,
    is_signature: adventure.is_signature ?? false,
    // SEO
    seo_title: adventure.seo_title ?? "",
    seo_description: adventure.seo_description ?? "",
  });

  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));
  const toggleSeason = (s: string) =>
    set("best_season", form.best_season.includes(s) ? form.best_season.filter((x: string) => x !== s) : [...form.best_season, s]);

  async function save() {
    setBusy(true);
    try {
      const payload: any = {
        name: form.name,
        slug: form.slug,
        type: form.type || null,
        tagline: form.tagline || null,
        description: form.description || null,
        location_name: form.location_name || null,
        province: form.province || null,
        price_from: form.price_from ? parseInt(form.price_from) : null,
        price_to: form.price_to ? parseInt(form.price_to) : null,
        currency: form.currency || "USD",
        price_note: form.price_note || null,
        duration_hours: form.duration_hours ? parseFloat(form.duration_hours) : null,
        duration_label: form.duration_label || null,
        difficulty: form.difficulty || null,
        fitness_required: form.fitness_required || null,
        min_age: form.min_age ? parseInt(form.min_age) : null,
        group_size_min: form.group_size_min ? parseInt(form.group_size_min) : null,
        group_size_max: form.group_size_max ? parseInt(form.group_size_max) : null,
        best_season: form.best_season,
        operator_name: form.operator_name || null,
        operator_phone: form.operator_phone || null,
        operator_email: form.operator_email || null,
        operator_website: form.operator_website || null,
        affiliate_url: form.affiliate_url || null,
        highlights: form.highlights.filter((h: string) => h?.trim()),
        warnings: form.warnings.filter((w: string) => w?.trim()),
        whats_included: form.whats_included.filter((w: string) => w?.trim()),
        whats_excluded: form.whats_excluded.filter((w: string) => w?.trim()),
        what_to_bring: form.what_to_bring.filter((w: string) => w?.trim()),
        cover_image_url: form.cover_image_url || null,
        gallery_urls: form.gallery_urls,
        video_url: form.video_url || null,
        is_published: form.is_published,
        is_featured: form.is_featured,
        is_signature: form.is_signature,
        seo_title: form.seo_title || null,
        seo_description: form.seo_description || null,
      };

      if (form.latitude && form.longitude && !isNaN(parseFloat(form.latitude)) && !isNaN(parseFloat(form.longitude))) {
        payload.coordinates = `POINT(${parseFloat(form.longitude)} ${parseFloat(form.latitude)})`;
      }

      const r = await fetch(`/api/admin/adventures/${adventure.id}`, {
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
      const r = await fetch(`/api/admin/adventures/${adventure.id}/enrich-photos`, { method: "POST" });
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
      const url = `/api/admin/adventures/${adventure.id}/enrich-content${force ? "?force=true" : ""}`;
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
            <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2">Edit Adventure</p>
            <h1 className="text-white font-display text-3xl">{adventure.name}</h1>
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
              <Input label="Name" value={form.name} onChange={(v) => set("name", v)} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Slug" value={form.slug} onChange={(v) => set("slug", v)} />
                <Input label="Type (e.g. paragliding, rafting)" value={form.type} onChange={(v) => set("type", v)} />
              </div>
              <Input label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} />
              <Textarea label={`Description (${form.description.length} chars)`} value={form.description} onChange={(v) => set("description", v)} rows={8} />
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">📍 Location</h3>
              <Input label="Location name (e.g. Sarangkot)" value={form.location_name} onChange={(v) => set("location_name", v)} />
              <Select label="Province" value={form.province} options={["", ...PROVINCES]} onChange={(v) => set("province", v)} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Latitude" value={form.latitude} onChange={(v) => set("latitude", v)} placeholder="28.21" />
                <Input label="Longitude" value={form.longitude} onChange={(v) => set("longitude", v)} placeholder="83.93" />
              </div>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">💵 Pricing</h3>
              <div className="grid grid-cols-3 gap-3">
                <Input label="From" value={form.price_from} onChange={(v) => set("price_from", v)} type="number" />
                <Input label="To" value={form.price_to} onChange={(v) => set("price_to", v)} type="number" />
                <Input label="Currency" value={form.currency} onChange={(v) => set("currency", v)} placeholder="USD" />
              </div>
              <Input label="Price note" value={form.price_note} onChange={(v) => set("price_note", v)} placeholder="e.g. Per person, group rates available" />
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">⏱ Logistics</h3>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Duration (hours)" value={form.duration_hours} onChange={(v) => set("duration_hours", v)} type="number" />
                <Input label="Duration label" value={form.duration_label} onChange={(v) => set("duration_label", v)} placeholder="e.g. Half day" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Difficulty" value={form.difficulty} options={DIFFICULTIES} onChange={(v) => set("difficulty", v)} />
                <Select label="Fitness required" value={form.fitness_required} options={FITNESS_LEVELS} onChange={(v) => set("fitness_required", v)} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Min age" value={form.min_age} onChange={(v) => set("min_age", v)} type="number" />
                <Input label="Group size min" value={form.group_size_min} onChange={(v) => set("group_size_min", v)} type="number" />
                <Input label="Group size max" value={form.group_size_max} onChange={(v) => set("group_size_max", v)} type="number" />
              </div>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">🏢 Operator</h3>
              <Input label="Operator name" value={form.operator_name} onChange={(v) => set("operator_name", v)} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Phone" value={form.operator_phone} onChange={(v) => set("operator_phone", v)} />
                <Input label="Email" value={form.operator_email} onChange={(v) => set("operator_email", v)} type="email" />
              </div>
              <Input label="Website" value={form.operator_website} onChange={(v) => set("operator_website", v)} placeholder="https://" />
              <Input label="Affiliate booking URL" value={form.affiliate_url} onChange={(v) => set("affiliate_url", v)} placeholder="https://" />
            </div>

            <ArrayEditor title="✨ Highlights" hint="What makes this experience worth doing" items={form.highlights} onChange={(items) => set("highlights", items)} />
            <ArrayEditor title="✓ What's Included" hint="Gear, transport, food, etc." items={form.whats_included} onChange={(items) => set("whats_included", items)} />
            <ArrayEditor title="✗ What's Excluded" hint="What guests pay extra for" items={form.whats_excluded} onChange={(items) => set("whats_excluded", items)} />
            <ArrayEditor title="🎒 What to Bring" hint="What guests should bring" items={form.what_to_bring} onChange={(items) => set("what_to_bring", items)} />
            <ArrayEditor title="⚠ Warnings" hint="Safety notes, restrictions, important info" items={form.warnings} onChange={(items) => set("warnings", items)} />
          </div>

          {/* RIGHT: sidebar */}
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
              <Input label="Video URL (YouTube/Vimeo)" value={form.video_url} onChange={(v) => set("video_url", v)} placeholder="https://" />
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Status</h3>
              {[
                { key: "is_published", label: "Published (live)" },
                { key: "is_featured", label: "Featured" },
                { key: "is_signature", label: "Signature experience" },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={(form as any)[key]} onChange={(e) => set(key, e.target.checked)} className="accent-brand-500" />
                  <span className="text-white/75 text-sm">{label}</span>
                </label>
              ))}
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Best Season</h3>
              <div className="flex flex-wrap gap-2">
                {SEASONS.map(s => (
                  <button key={s} type="button" onClick={() => toggleSeason(s)} className={`px-3 py-1 rounded text-xs capitalize ${form.best_season.includes(s) ? "bg-brand-500/15 text-brand-400 border border-brand-500/30" : "bg-white/[0.04] text-white/75 border border-white/[0.08]"}`}>
                    {s}
                  </button>
                ))}
              </div>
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
