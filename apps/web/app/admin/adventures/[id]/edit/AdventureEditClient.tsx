"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdventureEditClient({ adventure }: { adventure: any }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [data, setData] = useState({
    name: adventure.name ?? "",
    tagline: adventure.tagline ?? "",
    description: adventure.description ?? "",
    type: adventure.type ?? "",
    province: adventure.province ?? "",
    difficulty: adventure.difficulty ?? "",
    price_from: adventure.price_from ?? 0,
    duration_hours: adventure.duration_hours ?? 0,
    cover_image_url: adventure.cover_image_url ?? "",
    is_published: adventure.is_published ?? false,
    highlights: (adventure.highlights ?? []).join("\n"),
    warnings: (adventure.warnings ?? []).join("\n"),
  });

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const payload = {
        ...data,
        highlights: data.highlights.split("\n").map((s) => s.trim()).filter(Boolean),
        warnings: data.warnings.split("\n").map((s) => s.trim()).filter(Boolean),
      };
      const res = await fetch(`/api/admin/adventures/${adventure.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg(`✗ ${d.error}`);
      } else {
        setMsg("✓ Saved");
        router.refresh();
      }
    } catch (e: any) {
      setMsg(`✗ ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Name"><input value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })} className={inputCls} /></Field>
      <Field label="Tagline"><input value={data.tagline} onChange={(e) => setData({ ...data, tagline: e.target.value })} className={inputCls} /></Field>
      <Field label="Description"><textarea value={data.description} onChange={(e) => setData({ ...data, description: e.target.value })} rows={8} className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Type"><input value={data.type} onChange={(e) => setData({ ...data, type: e.target.value })} className={inputCls} /></Field>
        <Field label="Province"><input value={data.province} onChange={(e) => setData({ ...data, province: e.target.value })} className={inputCls} /></Field>
        <Field label="Difficulty"><input value={data.difficulty} onChange={(e) => setData({ ...data, difficulty: e.target.value })} className={inputCls} /></Field>
        <Field label="Price from (USD)"><input type="number" value={data.price_from} onChange={(e) => setData({ ...data, price_from: Number(e.target.value) })} className={inputCls} /></Field>
        <Field label="Duration (hours)"><input type="number" value={data.duration_hours} onChange={(e) => setData({ ...data, duration_hours: Number(e.target.value) })} className={inputCls} /></Field>
        <Field label="Cover image URL"><input value={data.cover_image_url} onChange={(e) => setData({ ...data, cover_image_url: e.target.value })} className={inputCls} /></Field>
      </div>
      <Field label="Highlights (one per line)"><textarea value={data.highlights} onChange={(e) => setData({ ...data, highlights: e.target.value })} rows={5} className={inputCls} /></Field>
      <Field label="Warnings (one per line)"><textarea value={data.warnings} onChange={(e) => setData({ ...data, warnings: e.target.value })} rows={3} className={inputCls} /></Field>
      <label className="flex items-center gap-2 text-white/70 cursor-pointer">
        <input type="checkbox" checked={data.is_published} onChange={(e) => setData({ ...data, is_published: e.target.checked })} className="accent-brand-500" />
        Published
      </label>
      <div className="flex items-center gap-3 pt-4 border-t border-white/[0.08]">
        <button onClick={save} disabled={busy} className="bg-brand-500 hover:bg-brand-600 text-white px-6 py-2 rounded-md font-medium disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        {msg && <span className={msg.startsWith("✓") ? "text-emerald-400 text-sm" : "text-red-400 text-sm"}>{msg}</span>}
      </div>
    </div>
  );
}

const inputCls = "w-full bg-white/[0.04] border border-white/[0.1] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-white/50 text-xs font-mono uppercase tracking-widest mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}
