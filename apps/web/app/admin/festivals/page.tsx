import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { SearchBar } from "@/components/admin/SearchBar";
import { BulkSelectionProvider, BulkCheckbox, BulkSelectAll } from "@/components/admin/BulkSelectionTable";

async function getFestivals(page = 1, filter?: string, search?: string) {
  const supabase = createAdminClient();
  const pageSize = 30;
  const offset = (page - 1) * pageSize;
  let query = supabase
    .from("festivals")
    .select("id, slug, name, name_nepali, festival_type, season, is_jatra, is_kathmandu_valley, importance_rank, start_date, year, is_published, cover_image_url, updated_at", { count: "exact" })
    .order("importance_rank", { ascending: true, nullsFirst: false })
    .order("start_date", { ascending: true })
    .range(offset, offset + pageSize - 1);
  if (filter === "published") query = query.eq("is_published", true);
  if (filter === "unpublished") query = query.eq("is_published", false);
  if (filter === "jatras") query = query.eq("is_jatra", true);
  if (filter === "no_image") query = query.is("cover_image_url", null);
  if (search) query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%,name_nepali.ilike.%${search}%`);
  return query;
}

export default async function AdminFestivalsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; filter?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const page = parseInt(sp.page ?? "1");
  const { data, count } = await getFestivals(page, sp.filter, sp.search);
  const allIds = (data ?? []).map((f: any) => f.id);

  return (
    <BulkSelectionProvider resource="festivals" allIds={allIds}>
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-white font-display text-2xl font-semibold">Festivals</h1>
          <p className="text-white/65 text-sm mt-1">{count ?? 0} total</p>
        </div>
        <Link href="/admin/festivals/new" className="btn-primary text-sm px-5 py-2.5 rounded-xl">
          + Add Festival
        </Link>
      </div>

      <SearchBar placeholder="Search festivals by name (English or Nepali) or slug..." />

      <div className="flex gap-2 mb-6">
        {[
          { value: undefined, label: "All" },
          { value: "published", label: "Published" },
          { value: "unpublished", label: "Drafts" },
          { value: "jatras", label: "Jatras" },
          { value: "no_image", label: "Missing image" },
        ].map((f) => (
          <Link
            key={f.label}
            href={f.value ? `/admin/festivals?filter=${f.value}` : "/admin/festivals"}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              sp.filter === f.value || (!sp.filter && !f.value)
                ? "border-brand-500/40 bg-brand-500/10 text-brand-400"
                : "border-white/[0.08] text-white/70 hover:text-white/70"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.07]">
              {["__bulk__", "", "Name", "Type", "Date", "Status", ""].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-white/65 text-xs font-mono uppercase tracking-wider">{h === "__bulk__" ? <BulkSelectAll allIds={allIds} /> : h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {(data ?? []).map((f: any) => (
              <tr key={f.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 w-10"><BulkCheckbox id={f.id} /></td>
                <td className="px-4 py-2 w-14">
                  {f.cover_image_url ? (
                    <img src={f.cover_image_url} alt="" className="w-10 h-10 object-cover rounded" />
                  ) : (
                    <div className="w-10 h-10 bg-white/[0.04] rounded flex items-center justify-center">
                      <span className="text-white/65 text-[10px]">no img</span>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-white/80 font-medium">{f.name}</p>
                    {f.name_nepali && <p className="text-white/65 text-xs">{f.name_nepali}</p>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-white/75 text-xs capitalize">{f.festival_type ?? "—"}</span>
                  {f.is_jatra && <span className="ml-2 text-[8px] text-purple-400 border border-purple-500/30 bg-purple-500/10 px-1.5 py-0.5 rounded-full uppercase font-mono">Jatra</span>}
                </td>
                <td className="px-4 py-3 text-white/70 text-xs">
                  {f.start_date ? new Date(f.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                  {f.season && <span className="block text-white/65 text-[10px] capitalize">{f.season}</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${
                    f.is_published
                      ? "text-brand-400 border-brand-500/25 bg-brand-500/[0.07]"
                      : "text-white/65 border-white/10"
                  }`}>
                    {f.is_published ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <Link href={`/festivals/${f.slug}`} target="_blank" className="text-white/65 text-xs hover:text-white/60">View</Link>
                    <Link href={`/admin/festivals/${f.id}/edit`} className="text-brand-400 text-xs hover:text-brand-300">Edit</Link>
                    <DeleteButton id={f.id} name={f.name} resource="festivals" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(count ?? 0) > 30 && (
        <div className="flex gap-3 mt-6 justify-center">
          {page > 1 && (
            <Link href={`/admin/festivals?page=${page - 1}${sp.filter ? `&filter=${sp.filter}` : ""}`} className="btn-ghost px-4 py-2 rounded-lg text-sm">← Prev</Link>
          )}
          <span className="text-white/65 text-sm self-center">Page {page} of {Math.ceil((count ?? 0) / 30)}</span>
          {page < Math.ceil((count ?? 0) / 30) && (
            <Link href={`/admin/festivals?page=${page + 1}${sp.filter ? `&filter=${sp.filter}` : ""}`} className="btn-primary px-4 py-2 rounded-lg text-sm">Next →</Link>
          )}
        </div>
      )}
    </div>
    </BulkSelectionProvider>
  );
}
