import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { EnrichButton } from "@/components/admin/EnrichButton";
import { VerifyButton } from "@/components/admin/VerifyButton";

export const dynamic = "force-dynamic";

type Tab = "destinations" | "treks" | "adventures" | "festivals";

const TAB_LABELS: Record<Tab, string> = {
  destinations: "Destinations",
  treks: "Treks",
  adventures: "Adventures",
  festivals: "Festivals",
};

function statusIcon(present: boolean) { return present ? "✓" : "✗"; }
function statusClass(present: boolean) { return present ? "text-emerald-400" : "text-red-400"; }

// ─── Field configs per resource ─────────────────────────────
type FieldCheck = { key: string; label: string; check: (row: any) => boolean };

const FIELDS: Record<Tab, FieldCheck[]> = {
  destinations: [
    { key: "tagline", label: "Tagline", check: (d) => !!d.tagline && d.tagline.length >= 10 },
    { key: "description", label: "Desc", check: (d) => !!d.description && d.description.length >= 50 },
    { key: "highlights", label: "Highlights", check: (d) => d.highlights?.length > 0 },
    { key: "warnings", label: "Warnings", check: (d) => d.warnings?.length > 0 },
    { key: "best_season", label: "Season", check: (d) => d.best_season?.length > 0 },
    { key: "cover_image_url", label: "Image", check: (d) => !!d.cover_image_url },
  ],
  treks: [
    { key: "description", label: "Desc", check: (t) => !!t.description && t.description.length >= 100 },
    { key: "highlights", label: "Highlights", check: (t) => t.highlights?.length > 0 },
    { key: "packing_list", label: "Packing", check: (t) => t.packing_list?.length > 0 },
    { key: "best_season", label: "Season", check: (t) => t.best_season?.length > 0 },
    { key: "permit_info", label: "Permits", check: (t) => !t.permit_required || !!t.permit_info },
    { key: "cover_image_url", label: "Image", check: (t) => !!t.cover_image_url },
  ],
  adventures: [
    { key: "tagline", label: "Tagline", check: (a) => !!a.tagline && a.tagline.length >= 10 },
    { key: "description", label: "Desc", check: (a) => !!a.description && a.description.length >= 100 },
    { key: "highlights", label: "Highlights", check: (a) => a.highlights?.length > 0 },
    { key: "whats_included", label: "Included", check: (a) => a.whats_included?.length > 0 },
    { key: "what_to_bring", label: "Bring", check: (a) => a.what_to_bring?.length > 0 },
    { key: "operator_name", label: "Operator", check: (a) => !!a.operator_name },
    { key: "cover_image_url", label: "Image", check: (a) => !!a.cover_image_url },
  ],
  festivals: [
    { key: "tagline", label: "Tagline", check: (f) => !!f.tagline && f.tagline.length >= 10 },
    { key: "description", label: "Desc", check: (f) => !!f.description && f.description.length >= 100 },
    { key: "full_story", label: "Story", check: (f) => !!f.full_story && f.full_story.length >= 200 },
    { key: "cultural_notes", label: "Culture", check: (f) => !!f.cultural_notes && f.cultural_notes.length >= 50 },
    { key: "etiquette_dos", label: "Do's", check: (f) => f.etiquette_dos?.length > 0 },
    { key: "etiquette_donts", label: "Don'ts", check: (f) => f.etiquette_donts?.length > 0 },
    { key: "cover_image_url", label: "Image", check: (f) => !!f.cover_image_url },
  ],
};

const SELECTS: Record<Tab, string> = {
  destinations: "id, name, slug, description, highlights, warnings, best_season, cover_image_url, tagline",
  treks: "id, name, slug, description, highlights, packing_list, best_season, permit_required, permit_info, cover_image_url",
  adventures: "id, name, slug, tagline, description, highlights, whats_included, what_to_bring, operator_name, cover_image_url",
  festivals: "id, name, slug, tagline, description, full_story, cultural_notes, etiquette_dos, etiquette_donts, cover_image_url",
};

async function fetchData(tab: Tab) {
  const supabase = createAdminClient();
  let query = supabase.from(tab).select(SELECTS[tab]).order("name");
  if (tab !== "festivals") query = query.eq("is_published", true);
  const { data } = await query;
  return data ?? [];
}

function computeScore(row: any, fields: FieldCheck[]) {
  let s = 0;
  for (const f of fields) if (f.check(row)) s++;
  return Math.round((s / fields.length) * 100);
}

export default async function DataQualityPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "destinations";
  const fields = FIELDS[tab];
  const rows = await fetchData(tab);
  const sorted = [...rows].sort((a, b) => computeScore(a, fields) - computeScore(b, fields));

  const totals = {
    total: rows.length,
    complete: rows.filter(r => computeScore(r, fields) === 100).length,
    incomplete: rows.filter(r => computeScore(r, fields) < 100).length,
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-display-md text-white mb-2">Data Quality</h1>
        <p className="text-white/70 text-sm">Find and fix entries missing key fields. AI fills using Wikipedia + Wikivoyage context.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={`/admin/data-quality?tab=${t}`}
            className={`text-xs px-4 py-2 rounded-full border transition-colors ${
              tab === t
                ? "border-brand-500/40 bg-brand-500/10 text-brand-400"
                : "border-white/[0.08] text-white/70 hover:text-white/70"
            }`}
          >
            {TAB_LABELS[t]}
          </Link>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="glass-card p-4">
          <p className="text-white/70 text-xs font-mono uppercase">Total</p>
          <p className="text-white text-2xl font-mono">{totals.total}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-emerald-400/60 text-xs font-mono uppercase">Complete</p>
          <p className="text-emerald-400 text-2xl font-mono">{totals.complete}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-red-400/60 text-xs font-mono uppercase">Needs work</p>
          <p className="text-red-400 text-2xl font-mono">{totals.incomplete}</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-white/70 text-xs font-mono uppercase tracking-widest border-b border-white/[0.08]">
            <tr>
              <th className="text-left py-3 px-3">Name</th>
              <th className="text-center py-3 px-2">%</th>
              {fields.map((f) => (
                <th key={f.key} className="text-center py-3 px-2">{f.label}</th>
              ))}
              <th className="text-right py-3 px-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r: any) => {
              const completeness = computeScore(r, fields);
              const scoreColor = completeness >= 80 ? "text-emerald-400" : completeness >= 50 ? "text-yellow-400" : "text-red-400";
              return (
                <tr key={r.id} className="border-b border-white/[0.04] hover:bg-white/[0.02]">
                  <td className="py-3 px-3">
                    <p className="text-white font-medium">{r.name}</p>
                    <p className="text-white/65 text-xs font-mono">{r.slug}</p>
                  </td>
                  <td className={`text-center font-mono font-semibold ${scoreColor}`}>{completeness}%</td>
                  {fields.map((f) => {
                    const ok = f.check(r);
                    return (
                      <td key={f.key} className={`text-center ${statusClass(ok)}`}>{statusIcon(ok)}</td>
                    );
                  })}
                  <td className="text-right py-3 px-3">
                    <div className="flex gap-2 justify-end items-center">
                      {completeness < 100 && <EnrichButton id={r.id} name={r.name} resource={tab} />}
                      <Link href={`/admin/${tab}/${r.id}/edit`} className="text-xs px-3 py-1.5 border border-white/[0.08] text-white/75 hover:text-white/80 hover:bg-white/[0.04] rounded">Edit</Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
