"use client";

import { TransportRoutesEditor } from "./TransportRoutesEditor";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const CATEGORIES = ["city","village","lake","trek","temple","waterfall","viewpoint","valley","park","cultural","hidden_gem"];
const PROVINCES = ["Koshi","Madhesh","Bagmati","Gandaki","Lumbini","Karnali","Sudurpashchim"];

export function DestinationEditClient({ destination: initial }: { destination: any }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: initial.name ?? "",
    nameNepali: initial.name_nepali ?? "",
    tagline: initial.tagline ?? "",
    description: initial.description ?? "",
    province: initial.province ?? "",
    category: initial.category ?? "",
    isHiddenGem: initial.is_hidden_gem ?? false,
    isFeatured: initial.is_featured ?? false,
    isPublished: initial.is_published ?? false,
    elevationM: initial.elevation_m?.toString() ?? "",
    bestSeason: initial.best_season ?? [],
    coverImageUrl: initial.cover_image_url ?? "",
    galleryUrls: initial.gallery_urls ?? [],
    tags: (initial.tags ?? []).join(", "),
    seoTitle: initial.seo_title ?? "",
    seoDescription: initial.seo_description ?? "",
    slug: initial.slug ?? "",
    videoUrl: initial.video_url ?? "",
    highlights: initial.highlights ?? [],
    warnings: initial.warnings ?? [],
    latitude: initial.coordinates?.lat?.toString() ?? "",
    longitude: initial.coordinates?.lng?.toString() ?? "",
  });

  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));
  const toggleSeason = (s: string) =>
    set("bestSeason", form.bestSeason.includes(s) ? form.bestSeason.filter((x: string) => x !== s) : [...form.bestSeason, s]);

  const [enriching, setEnriching] = useState(false);
  const [enrichingContent, setEnrichingContent] = useState(false);
  const handleEnrichContent = async (force: boolean = false) => {
    setEnrichingContent(true);
    try {
      const url = `/api/admin/destinations/${initial.id}/enrich-content${force ? "?force=true" : ""}`;
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success(`Enriched: ${data.updatedFields.join(", ")}`);
        setTimeout(() => router.refresh(), 800);
      } else {
        toast.error(data.message ?? data.error ?? "Enrichment failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setEnrichingContent(false);
    }
  };
  const handleEnrichPhotos = async () => {
    setEnriching(true);
    try {
      const res = await fetch(`/api/admin/destinations/${initial.id}/enrich-photos`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success(`Added ${data.photosAdded} photos. Total: ${data.galleryCount}`);
        setTimeout(() => router.refresh(), 800);
      } else {
        toast.error(data.message ?? "No photos found");
      }
    } catch {
      toast.error("Enrichment failed");
    } finally {
      setEnriching(false);
    }
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/destinations/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast.success("Destination updated");
      router.push("/admin/destinations");
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          {/* Main info */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Basic Info</h3>
            <AdminInput label="Name" value={form.name} onChange={(v) => set("name", v)} />
            <AdminInput label="Nepali Name" value={form.nameNepali} onChange={(v) => set("nameNepali", v)} />
            <AdminInput label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} />
            <AdminTextarea label="Description" value={form.description} onChange={(v) => set("description", v)} rows={6} />
          </div>

          {/* SEO */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">SEO</h3>
            <AdminInput label="SEO Title" value={form.seoTitle} onChange={(v) => set("seoTitle", v)} />
            <AdminTextarea label="SEO Description" value={form.seoDescription} onChange={(v) => set("seoDescription", v)} rows={3} />
          </div>

          {/* Media */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Cover Image</h3>
            <AdminInput label="Image URL" value={form.coverImageUrl} onChange={(v) => set("coverImageUrl", v)} placeholder="https://..." />
            {form.coverImageUrl && <img src={form.coverImageUrl} alt="" className="rounded-xl h-40 w-full object-cover" />}
            <button
              type="button"
              onClick={handleEnrichPhotos}
              disabled={enriching}
              className="w-full bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 border border-brand-500/30 text-xs font-medium px-4 py-2.5 rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {enriching ? "Fetching from Wikipedia..." : "✨ Enrich photos from Wikipedia"}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleEnrichContent(false)}
                disabled={enrichingContent}
                className="flex-1 bg-purple-500/15 hover:bg-purple-500/25 text-purple-400 border border-purple-500/30 text-xs font-medium px-3 py-2.5 rounded-lg transition-all disabled:opacity-50"
              >
                {enrichingContent ? "Writing..." : "🪄 Enrich content with AI"}
              </button>
              <button
                type="button"
                onClick={() => handleEnrichContent(true)}
                disabled={enrichingContent}
                title="Overwrite all existing description, tagline, SEO fields"
                className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-400/70 border border-purple-500/20 text-xs font-medium px-3 py-2.5 rounded-lg transition-all disabled:opacity-50"
              >
                ↻ Force
              </button>
            </div>

            {/* Gallery editor */}
            {form.galleryUrls && form.galleryUrls.length > 0 && (
              <div>
                <p className="text-white/70 text-xs font-mono uppercase tracking-wider mb-2">Gallery ({form.galleryUrls.length})</p>
                <div className="grid grid-cols-3 gap-2">
                  {form.galleryUrls.map((url: string, i: number) => (
                    <div key={url} className="relative group rounded-lg overflow-hidden border border-white/[0.08]">
                      <img src={url} alt="" className="w-full h-20 object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => set("galleryUrls", form.galleryUrls.filter((u: string) => u !== url))}
                          className="bg-red-500/80 hover:bg-red-500 text-white text-[10px] font-medium px-2 py-1 rounded"
                        >
                          Remove
                        </button>
                        {form.coverImageUrl !== url && (
                          <button
                            type="button"
                            onClick={() => set("coverImageUrl", url)}
                            className="bg-brand-500/80 hover:bg-brand-500 text-white text-[10px] font-medium px-2 py-1 rounded"
                          >
                            Set as cover
                          </button>
                        )}
                        {form.coverImageUrl === url && (
                          <span className="text-white text-[10px] font-mono">★ Cover</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-white/65 text-[10px] mt-2">Hover any photo to remove or set as cover. Click Save Changes when done.</p>
              </div>
            )}
          </div>

          {/* Transport routes */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">🚌 Transport Routes (How to get there)</h3>
            <p className="text-white/65 text-[10px]">Each entry shows on the destination page as a transport option.</p>
            <TransportRoutesEditor destinationId={initial.id} />
          </div>
        </div>

        <div className="space-y-5">
          {/* Slug + Video URL */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">URL & Video</h3>
            <AdminInput label="Slug (URL path)" value={form.slug} onChange={(v) => set("slug", v)} placeholder="e.g. namche-bazaar" />
            <p className="text-white/65 text-[10px]">⚠ Changing slug breaks existing links and SEO. Only edit if necessary.</p>
            <AdminInput label="Video URL (YouTube/Vimeo)" value={form.videoUrl} onChange={(v) => set("videoUrl", v)} placeholder="https://www.youtube.com/watch?v=..." />
          </div>

          {/* Coordinates */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">📍 Coordinates</h3>
            <div className="grid grid-cols-2 gap-2">
              <AdminInput label="Latitude" value={form.latitude} onChange={(v) => set("latitude", v)} placeholder="27.8054" />
              <AdminInput label="Longitude" value={form.longitude} onChange={(v) => set("longitude", v)} placeholder="86.7140" />
            </div>
            <p className="text-white/65 text-[10px]">Used for map markers, weather widget, and nearby destinations.</p>
          </div>

          {/* Highlights */}
          <div className="glass-card p-5 space-y-2">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">✨ Highlights (Quick Facts)</h3>
            <p className="text-white/65 text-[10px]">Short phrases shown on the destination page.</p>
            {form.highlights.map((h: string, i: number) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text"
                  value={h}
                  onChange={(e) => {
                    const next = [...form.highlights];
                    next[i] = e.target.value;
                    set("highlights", next);
                  }}
                  className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => set("highlights", form.highlights.filter((_: any, ix: number) => ix !== i))}
                  className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs px-2 rounded"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => set("highlights", [...form.highlights, ""])}
              className="w-full bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs py-2 rounded"
            >
              + Add highlight
            </button>
          </div>

          {/* Warnings */}
          <div className="glass-card p-5 space-y-2">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">⚠ Warnings & Safety</h3>
            <p className="text-white/65 text-[10px]">Cautions travelers should know.</p>
            {form.warnings.map((w: string, i: number) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text"
                  value={w}
                  onChange={(e) => {
                    const next = [...form.warnings];
                    next[i] = e.target.value;
                    set("warnings", next);
                  }}
                  className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => set("warnings", form.warnings.filter((_: any, ix: number) => ix !== i))}
                  className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-xs px-2 rounded"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => set("warnings", [...form.warnings, ""])}
              className="w-full bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-xs py-2 rounded"
            >
              + Add warning
            </button>
          </div>

          {/* Classification */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider">Classification</h3>
            <AdminSelect label="Province" value={form.province} options={PROVINCES} onChange={(v) => set("province", v)} />
            <AdminSelect label="Category" value={form.category} options={CATEGORIES} onChange={(v) => set("category", v)} />
            <div className="space-y-2">
              {[
                { key: "isHiddenGem", label: "Hidden Gem" },
                { key: "isFeatured", label: "Featured" },
                { key: "isPublished", label: "Published (live)" },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={(form as any)[key]} onChange={(e) => set(key, e.target.checked)} className="accent-brand-400" />
                  <span className="text-white/60 text-sm">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Seasons */}
          <div className="glass-card p-5">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider mb-3">Best Seasons</h3>
            <div className="flex flex-wrap gap-2">
              {["Spring", "Summer", "Autumn", "Winter"].map((s) => (
                <button key={s} type="button" onClick={() => toggleSeason(s)}
                  className={`px-3 py-1.5 rounded-full border text-xs transition-all ${
                    form.bestSeason.includes(s) ? "border-brand-500/50 bg-brand-500/10 text-brand-400" : "border-white/[0.08] text-white/70"
                  }`}>{s}</button>
              ))}
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="text-white/70 text-xs font-mono uppercase tracking-wider mb-3">Details</h3>
            <AdminInput label="Elevation (m)" value={form.elevationM} onChange={(v) => set("elevationM", v)} type="number" />
            <div className="mt-3">
              <AdminInput label="Tags (comma-separated)" value={form.tags} onChange={(v) => set("tags", v)} />
            </div>
          </div>

          <button onClick={handleSave} disabled={saving}
            className="btn-primary w-full py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60">
            {saving ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</> : "Save Changes"}
          </button>
        </div>
      </div>

      <style jsx>{`
        :global(.admin-i) { width:100%; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:0.625rem; padding:0.625rem 0.875rem; color:white; font-size:0.8125rem; outline:none; transition:border-color 0.2s; }
        :global(.admin-i:focus) { border-color:rgba(255,123,123,0.4); }
        :global(.admin-i::placeholder) { color:rgba(255,255,255,0.2); }
        :global(.admin-i option) { background:#0a0f0a; }
      `}</style>
    </div>
  );
}

function AdminInput({ label, value, onChange, type = "text", placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="text-white/65 text-xs font-mono block mb-1">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="admin-i w-full bg-white/[0.04] border border-white/[0.1] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-brand-500/40 transition-colors placeholder:text-white/65" />
    </div>
  );
}

function AdminTextarea({ label, value, onChange, rows = 4 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <div>
      <label className="text-white/65 text-xs font-mono block mb-1">{label}</label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className="admin-i w-full bg-white/[0.04] border border-white/[0.1] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-brand-500/40 transition-colors resize-none" />
    </div>
  );
}

function AdminSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-white/65 text-xs font-mono block mb-1">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="admin-i w-full bg-[#0a0f0a] border border-white/[0.1] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-brand-500/40 transition-colors capitalize">
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((o: string) => <option key={o} value={o} className="capitalize">{o.replace("_", " ")}</option>)}
      </select>
    </div>
  );
}
