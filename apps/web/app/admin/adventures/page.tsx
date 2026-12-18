import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { SearchBar } from "@/components/admin/SearchBar";
import { BulkSelectionProvider, BulkCheckbox, BulkSelectAll } from "@/components/admin/BulkSelectionTable";

async function getAdventures(page = 1, filter?: string, search?: string) {
  const supabase = createAdminClient();
  const pageSize = 20;
  const offset = (page - 1) * pageSize;
  let query = supabase
    .from("adventures")
    .select("id, slug, name, type, province, difficulty, price_from, currency, is_published, is_featured, is_signature, updated_at", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (filter === "published") query = query.eq("is_published", true);
  if (filter === "unpublished") query = query.eq("is_published", false);
  if (filter === "featured") query = query.eq("is_featured", true);
  if (filter === "signature") query = query.eq("is_signature", true);
  if (search) query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%`);
  return query;
}

export default async function AdminAdventuresPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; filter?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const page = parseInt(sp.page ?? "1");
  const { data, count } = await getAdventures(page, sp.filter, sp.search);
  const allIds = (data ?? []).map((a: any) => a.id);
  return (
    <BulkSelectionProvider resource="adventures" allIds={allIds}>
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-white font-display text-2xl font-semibold">Adventures</h1>
          <p className="text-white/65 text-sm mt-1">{count ?? 0} total</p>
        </div>
        <Link href="/admin/adventures/new" className="btn-primary text-sm px-5 py-2.5 rounded-xl">
          + Add Adventure
        </Link>
      </div>
      <SearchBar placeholder="Search adventures by name or slug..." />
      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {[
          { value: undefined, label: "All" },
          { value: "published", label: "Published" },
          { value: "unpublished", label: "Drafts" },
          { value: "featured", label: "Featured" },
          { value: "signature", label: "Signature" },
        ].map((f) => (
          <Link
            key={f.label}
            href={f.value ? `/admin/adventures?filter=${f.value}` : "/admin/adventures"}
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
      {/* Table */}
      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.07]">
              {["__bulk__", "Name", "Type", "Province", "Difficulty", "Price From", "Status", ""].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-white/65 text-xs font-mono uppercase tracking-wider">{h === "__bulk__" ? <BulkSelectAll allIds={allIds} /> : h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {(data ?? []).map((adv: any) => (
              <tr key={adv.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 w-10"><BulkCheckbox id={adv.id} /></td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-white/80 font-medium">{adv.name}</p>
                    <p className="text-white/65 text-xs font-mono">{adv.slug}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-white/75 text-xs capitalize">{adv.type?.replace("_", " ")}</span>
                  {adv.is_signature && <span className="ml-2 text-[8px] text-purple-400 border border-purple-500/30 bg-purple-500/10 px-1.5 py-0.5 rounded-full uppercase font-mono">Signature</span>}
                </td>
                <td className="px-4 py-3 text-white/70 text-xs">{adv.province ?? "—"}</td>
                <td className="px-4 py-3 text-white/75 text-xs capitalize">{adv.difficulty ?? "—"}</td>
                <td className="px-4 py-3 text-gold-400 text-xs font-mono">
                  {adv.price_from ? `${adv.currency ?? "USD"} ${adv.price_from}` : "—"}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${
                    adv.is_published
                      ? "text-brand-400 border-brand-500/25 bg-brand-500/[0.07]"
                      : "text-white/65 border-white/10"
                  }`}>
                    {adv.is_published ? "Published" : "Draft"}
                  </span>
                  {adv.is_featured && <span className="ml-1.5 text-[10px] text-gold-400">★</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <Link href={`/adventures/${adv.slug}`} target="_blank" className="text-white/65 text-xs hover:text-white/60">View</Link>
                    <Link href={`/admin/adventures/${adv.id}/edit`} className="text-brand-400 text-xs hover:text-brand-300">Edit</Link>
                    <DeleteButton id={adv.id} name={adv.name} resource="adventures" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Pagination */}
      {(count ?? 0) > 20 && (
        <div className="flex gap-3 mt-6 justify-center">
          {page > 1 && (
            <Link href={`/admin/adventures?page=${page - 1}${sp.filter ? `&filter=${sp.filter}` : ""}`} className="btn-ghost px-4 py-2 rounded-lg text-sm">← Prev</Link>
          )}
          <span className="text-white/65 text-sm self-center">Page {page} of {Math.ceil((count ?? 0) / 20)}</span>
          {page < Math.ceil((count ?? 0) / 20) && (
            <Link href={`/admin/adventures?page=${page + 1}${sp.filter ? `&filter=${sp.filter}` : ""}`} className="btn-primary px-4 py-2 rounded-lg text-sm">Next →</Link>
          )}
        </div>
      )}
    </div>
    </BulkSelectionProvider>
  );
}
