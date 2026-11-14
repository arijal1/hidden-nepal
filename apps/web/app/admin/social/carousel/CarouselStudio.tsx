"use client";

import { useState } from "react";
import { FactCheckPanel } from "@/components/admin/FactCheckPanel";

type Slide = { headline: string; body: string; photoQuery: string };
type Script = { title: string; slides: Slide[]; caption: string; hashtags: string[]; factsUsed: string[] };
type Photo = { url: string; pageUrl: string; credit: string; license: string; shareAlike: boolean };

const slideUrl = (s: Slide, i: number, total: number, p?: Photo) =>
  `/api/og/carousel?kind=slide&n=${i + 1}&total=${total}&h=${encodeURIComponent(s.headline)}&b=${encodeURIComponent(s.body ?? "")}${p ? `&image=${encodeURIComponent(p.url)}` : ""}`;

export function CarouselStudio({ destinations }: { destinations: { slug: string; name: string }[] }) {
  const [slug, setSlug] = useState(destinations.find((d) => d.slug === "pokhara")?.slug ?? destinations[0]?.slug ?? "");
  const [script, setScript] = useState<Script | null>(null);
  const [options, setOptions] = useState<Record<number, Photo[]>>({});
  const [chosen, setChosen] = useState<Record<number, Photo>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const [plats, setPlats] = useState<{ instagram: boolean; facebook: boolean }>({ instagram: true, facebook: true });
  const [posting, setPosting] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [when, setWhen] = useState("");
  const [postMsg, setPostMsg] = useState<string[]>([]);

  async function api(url: string, init?: RequestInit) {
    const r = await fetch(url, init);
    const t = await r.text();
    let j: any = null; try { j = JSON.parse(t); } catch {}
    if (!r.ok || !j) throw new Error(j?.error ?? `Request failed (${r.status})`);
    return j;
  }

  async function generate() {
    setBusy(true); setErr(""); setScript(null); setOptions({}); setChosen({}); setAllowed(false);
    try {
      const j = await api("/api/admin/social/carousel-script", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }) });
      const s: Script = j.script;
      setScript(s);
      // Auto-find a photo for each slide (first licence-safe result), in parallel.
      await Promise.all(s.slides.slice(0, -1).map(async (sl, i) => {
        try {
          const pj = await api(`/api/admin/social/photos?q=${encodeURIComponent(sl.photoQuery)}`);
          setOptions((o) => ({ ...o, [i]: pj.photos }));
          if (pj.photos[0]) setChosen((c) => ({ ...c, [i]: pj.photos[0] }));
        } catch { /* leave empty, user can retry */ }
      }));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  const photoSlides = script ? script.slides.length - 1 : 0;
  const credits = Object.values(chosen).filter((p, i, a) => a.findIndex((x) => x.url === p.url) === i).map((p) => p.credit);
  const creditsUrl = `/api/og/carousel?kind=credits&credits=${encodeURIComponent(credits.join("|"))}`;
  const fullCaption = script ? `${script.caption}\n\nPhotos: Wikimedia Commons (see last slide)\n\n${script.hashtags.join(" ")}` : "";

  async function publish() {
    if (!script) return;
    const platforms = (Object.keys(plats) as (keyof typeof plats)[]).filter((k) => plats[k]);
    if (!platforms.length) { setPostMsg(["Pick a platform"]); return; }
    if (!window.confirm(`Publish this carousel now to ${platforms.join(" + ")}? It goes live immediately.`)) return;
    setPosting(true); setPostMsg([]);
    try {
      const j = await api("/api/admin/social/publish-carousel", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug, caption: fullCaption, platforms, credits,
          slides: script.slides.map((sl, i) => ({ headline: sl.headline, body: sl.body, image: chosen[i]?.url })),
        }),
      });
      setPostMsg(Object.entries(j.results as Record<string, { ok: boolean; url?: string; error?: string }>).map(([k, v]) => v.ok ? `✓ ${k}: ${v.url ?? "published"}` : `✗ ${k}: ${v.error}`));
    } catch (e) { setPostMsg([(e as Error).message]); } finally { setPosting(false); }
  }

  async function schedule() {
    if (!script || !when) { setPostMsg(["Pick a date and time"]); return; }
    const platforms = (Object.keys(plats) as (keyof typeof plats)[]).filter((k) => plats[k]);
    setPosting(true); setPostMsg([]);
    try {
      const j = await api("/api/admin/social/schedule", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "carousel", slug, caption: fullCaption, platforms, when: new Date(when).toISOString(),
          carousel: { credits, slides: script.slides.map((sl, i) => ({ headline: sl.headline, body: sl.body, image: chosen[i]?.url })) } }),
      });
      setPostMsg([`✓ Scheduled for ${new Date(j.scheduled_for).toLocaleString()} (see Calendar)`]);
    } catch (e) { setPostMsg([(e as Error).message]); } finally { setPosting(false); }
  }

  function copy(label: string, text: string) {
    navigator.clipboard?.writeText(text).then(() => { setCopied(label); setTimeout(() => setCopied(""), 1500); });
  }

  return (
    <div className="max-w-5xl space-y-6 p-6 text-white">
      <div>
        <h1 className="text-2xl font-bold">Carousel Studio</h1>
        <p className="text-sm text-white/50">6 slides from a destination page, photos auto-picked from licence-safe Commons results, credits slide built for you.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select value={slug} onChange={(e) => setSlug(e.target.value)} className="rounded-lg border border-white/15 bg-base-900 px-3 py-2 text-sm">
          {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
        <button onClick={generate} disabled={busy} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium hover:bg-brand-400 disabled:opacity-50">
          {busy ? "Building…" : "Build carousel"}
        </button>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}

      {script && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {script.slides.map((s, i) => {
              const last = i === script.slides.length - 1;
              const p = chosen[i];
              const src = slideUrl(s, i, script.slides.length + 1, p);
              return (
                <div key={i} className="space-y-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={s.headline} className="w-full rounded-lg bg-white/5" style={{ aspectRatio: "4 / 5" }} />
                  <div className="flex items-center gap-2 text-[11px] text-white/50">
                    <a href={src} download={`slide-${i + 1}.jpg`} className="underline">Download</a>
                    {!last && (options[i]?.length ?? 0) > 1 && (
                      <button onClick={() => {
                        const list = options[i]; const idx = list.findIndex((x) => x.url === p?.url);
                        setChosen((c) => ({ ...c, [i]: list[(idx + 1) % list.length] }));
                      }} className="underline">Next photo ({options[i].length})</button>
                    )}
                    {!last && !p && <span className="text-amber-400">no photo found</span>}
                  </div>
                  {p && <p className="text-[10px] leading-tight text-white/35">{p.license}{p.shareAlike ? " · share-alike" : ""} · {p.credit}</p>}
                </div>
              );
            })}
            <div className="space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={creditsUrl} alt="Credits" className="w-full rounded-lg bg-white/5" style={{ aspectRatio: "4 / 5" }} />
              <a href={creditsUrl} download="slide-credits.jpg" className="text-[11px] text-white/50 underline">Download credits slide</a>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
            <p className="whitespace-pre-wrap">{fullCaption}</p>
            <button onClick={() => copy("caption", fullCaption)} className="rounded border border-white/15 px-3 py-1 text-xs hover:bg-white/[0.06]">{copied === "caption" ? "Copied" : "Copy caption"}</button>
            <FactCheckPanel slug={slug} onChange={setAllowed} texts={[...script.slides.flatMap((x) => [x.headline, x.body]), script.caption]} />
            <div className="flex flex-wrap items-center gap-4 border-t border-white/10 pt-3">
              <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={plats.instagram} onChange={(e) => setPlats({ ...plats, instagram: e.target.checked })} /> Instagram</label>
              <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={plats.facebook} onChange={(e) => setPlats({ ...plats, facebook: e.target.checked })} /> Facebook</label>
              <button onClick={publish} disabled={posting || !allowed} title={allowed ? "" : "Run the fact-check first"} className="rounded bg-emerald-500 px-4 py-1.5 text-xs font-medium hover:bg-emerald-600 disabled:opacity-50">{posting ? "Working…" : "Publish now"}</button>
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="rounded border border-white/15 bg-base-900 px-2 py-1 text-xs" />
              <button onClick={schedule} disabled={posting || !allowed || !when} title={!allowed ? "Run the fact-check first" : !when ? "Pick a date and time" : ""} className="rounded border border-white/20 px-3 py-1.5 text-xs hover:bg-white/[0.06] disabled:opacity-50">Schedule</button>
            </div>
            {(!allowed || !when) && <p className="text-xs text-amber-400">{!allowed ? "Publish and Schedule are locked until the fact-check above passes (or you tick the override)." : "Pick a date and time to enable Schedule."}</p>}
            {postMsg.map((m, i) => <p key={i} className={`break-all text-xs ${m.startsWith("✓") ? "text-emerald-400" : "text-red-400"}`}>{m}</p>)}
            <p className="text-xs text-white/40">Or post manually: slides in order, then the credits slide last. Put the link in the first comment, not the caption.</p>
          </div>

          <details className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
            <summary className="cursor-pointer text-white/60">Facts used (check against the page)</summary>
            <ul className="mt-2 list-disc pl-5 text-white/70">{script.factsUsed.map((f, i) => <li key={i}>{f}</li>)}</ul>
          </details>
        </div>
      )}
    </div>
  );
}
