"use client";

import { useState } from "react";
import { renderReel } from "@/lib/social/render-reel-client";

type Script = {
  pillar: string; hook: string; voiceover: string[];
  shots: { photoQuery: string; onScreenText: string; seconds: number }[];
  cta: string; caption: string; hashtags: string[]; factsUsed: string[];
};
type Diag = { files: number; noInfo: number; badMime: number; tooSmall: number; licenseRejected: number; licensesSeen: string[]; queries: string[] };
type Photo = { title: string; url: string; width: number; height: number; pageUrl: string; license: string; credit: string; shareAlike: boolean };

export function ReelStudio({ destinations }: { destinations: { slug: string; name: string }[] }) {
  const [slug, setSlug] = useState(destinations.find((d) => d.slug === "pokhara")?.slug ?? destinations[0]?.slug ?? "");
  const [voice, setVoice] = useState(false);
  const [script, setScript] = useState<Script | null>(null);
  const [photos, setPhotos] = useState<Record<number, Photo[]>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState<Record<number, boolean>>({});
  const [diags, setDiags] = useState<Record<number, Diag>>({});
  const [shotErr, setShotErr] = useState<Record<number, string>>({});
  const [chosen, setChosen] = useState<Record<number, Photo>>({});
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [video, setVideo] = useState<{ url: string; ext: string; seconds: number } | null>(null);
  const [renderErr, setRenderErr] = useState("");

  async function generate() {
    setBusy(true); setErr(""); setScript(null); setPhotos({}); setChosen({}); setVideo(null);
    try {
      const r = await fetch("/api/admin/social/reel-script", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, voice }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Failed");
      setScript(j.script);
      // Auto-pick a licence-safe photo for every shot so the Reel can be rendered straight away.
      (j.script.shots as { photoQuery: string }[]).forEach((sh, i) => { void findPhotos(i, sh.photoQuery, true); });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function render() {
    if (!script) return;
    setRendering(true); setRenderErr(""); setProgress(0); setVideo(null);
    try {
      const shots = script.shots.map((sh, i) => ({ text: i === 0 ? script.hook : sh.onScreenText, seconds: sh.seconds, imageUrl: chosen[i]?.url }));
      if (shots.some((x) => !x.imageUrl)) throw new Error("Every shot needs a photo. Use Find photos on the shots marked 'no photo'.");
      const credits = Object.values(chosen).filter((p, i, a) => a.findIndex((x) => x.url === p.url) === i).map((p) => p.credit);
      const r = await renderReel({ shots: shots as { text: string; seconds: number; imageUrl: string }[], credits, onProgress: setProgress });
      setVideo({ url: URL.createObjectURL(r.blob), ext: r.ext, seconds: r.seconds });
    } catch (e) { setRenderErr((e as Error).message); } finally { setRendering(false); }
  }

  const [coverMsg, setCoverMsg] = useState<Record<string, string>>({});
  async function useCover(p: Photo) {
    setCoverMsg((m) => ({ ...m, [p.url]: "Saving…" }));
    try {
      const r = await fetch("/api/admin/social/use-cover", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, url: p.url, credit: p.credit, pageUrl: p.pageUrl }),
      });
      const j = await r.json();
      setCoverMsg((m) => ({ ...m, [p.url]: r.ok ? "✓ Set as cover" : j.error ?? "Failed" }));
    } catch { setCoverMsg((m) => ({ ...m, [p.url]: "Failed" })); }
  }

  async function findPhotos(i: number, q: string, auto = false) {
    setLoading((l) => ({ ...l, [i]: true }));
    setShotErr((e) => ({ ...e, [i]: "" }));
    try {
      const r = await fetch(`/api/admin/social/photos?q=${encodeURIComponent(q)}`);
      const text = await r.text();
      let j: any = null;
      try { j = JSON.parse(text); } catch { /* not JSON, e.g. a redirect or HTML error page */ }
      if (!r.ok || !j) throw new Error(j?.error ?? `Request failed (${r.status}). ${r.status === 401 || r.status === 403 ? "Please sign in as admin." : ""}`);
      setPhotos((p) => ({ ...p, [i]: j.photos }));
      if (auto && j.photos[0]) setChosen((c) => ({ ...c, [i]: j.photos[0] }));
      if (j.diag) setDiags((d) => ({ ...d, [i]: j.diag }));
    } catch (e) {
      setShotErr((m) => ({ ...m, [i]: (e as Error).message }));
    } finally {
      setLoading((l) => ({ ...l, [i]: false }));
    }
  }

  return (
    <div className="max-w-4xl space-y-6 p-6 text-white">
      <div>
        <h1 className="text-2xl font-bold">Reel Studio</h1>
        <p className="text-sm text-white/50">Generate a 20-30s Reel script from a destination page, then find licence-checked photos for each shot.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select value={slug} onChange={(e) => setSlug(e.target.value)} className="rounded-lg border border-white/15 bg-base-900 px-3 py-2 text-sm">
          {destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Include voiceover lines
        </label>
        <button onClick={generate} disabled={busy} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium hover:bg-brand-400 disabled:opacity-50">
          {busy ? "Generating…" : "Generate script"}
        </button>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}

      {script && (
        <div className="space-y-5">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-widest text-brand-400">Hook</p>
            <p className="text-xl font-bold">{script.hook}</p>
          </div>

          <div className="space-y-3">
            {script.shots.map((s, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Shot {i + 1} <span className="font-normal text-white/40">· {s.seconds}s</span></p>
                  <button onClick={() => findPhotos(i, s.photoQuery)} className="rounded-lg border border-white/15 px-3 py-1 text-xs hover:bg-white/[0.06]">{loading[i] ? "Searching…" : "Find photos"}</button>
                </div>
                <p className="mt-1 text-lg">&ldquo;{s.onScreenText}&rdquo;</p>
                {script.voiceover[i] && <p className="text-sm italic text-white/60">🎙 {script.voiceover[i]}</p>}
                <p className="text-xs text-white/40">Search: {s.photoQuery}</p>
                {shotErr[i] && <p className="mt-2 text-xs text-red-400">{shotErr[i]}</p>}
                <p className="mt-1 text-xs">
                  {chosen[i] ? <span className="text-emerald-400">✓ photo picked</span> : <span className="text-amber-400">no photo</span>}
                  {(photos[i]?.length ?? 0) > 1 && (
                    <button onClick={() => { const l = photos[i]; const k = l.findIndex((x) => x.url === chosen[i]?.url); setChosen((c) => ({ ...c, [i]: l[(k + 1) % l.length] })); }} className="ml-3 underline text-white/60">Next photo</button>
                  )}
                </p>
                {photos[i] && (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {photos[i].length === 0 && (
                      <p className="col-span-full text-xs text-white/50">
                        No usable photos. {diags[i] ? `Commons returned ${diags[i].files} files: ${diags[i].tooSmall} too small, ${diags[i].licenseRejected} rejected for licence${diags[i].licensesSeen.length ? ` (${diags[i].licensesSeen.join(" | ")})` : ""}, ${diags[i].badMime} wrong type, ${diags[i].noInfo} without data.` : ""}
                      </p>
                    )}
                    {photos[i].map((p) => (
                      <div key={p.url}>
                        <a href={p.pageUrl} target="_blank" rel="noopener noreferrer" className="block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt={p.title} loading="lazy" className="h-28 w-full rounded-lg object-cover" />
                          <p className="mt-1 text-[10px] leading-tight text-white/50">{p.license}{p.shareAlike ? " · share-alike" : ""}</p>
                          <p className="text-[10px] leading-tight text-white/35">{p.credit}</p>
                        </a>
                        <button onClick={() => useCover(p)} className="mt-1 rounded border border-white/15 px-2 py-0.5 text-[10px] hover:bg-white/[0.06]">
                          {coverMsg[p.url] ?? "Use as cover"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={render} disabled={rendering} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium hover:bg-emerald-600 disabled:opacity-50">
                {rendering ? `Rendering… ${Math.round(progress * 100)}%` : "Render Reel (MP4)"}
              </button>
              <span className="text-xs text-white/40">Keep this tab open and in front while it renders (about as long as the video). Use Chrome.</span>
            </div>
            {renderErr && <p className="text-xs text-red-400">{renderErr}</p>}
            {video && (
              <div className="space-y-2">
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <video src={video.url} controls className="max-h-[480px] rounded-lg" />
                <a href={video.url} download={`reel-${slug}.${video.ext}`} className="inline-block rounded border border-white/15 px-3 py-1 text-xs hover:bg-white/[0.06]">Download .{video.ext} ({Math.round(video.seconds)}s)</a>
                {video.ext !== "mp4" && <p className="text-xs text-amber-400">This browser produced WebM. Instagram needs MP4, so render in Chrome.</p>}
                <p className="text-xs text-white/40">Silent by design: add trending audio in the Instagram/Facebook app when you post.</p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2 text-sm">
            <p><span className="text-white/40">CTA:</span> {script.cta}</p>
            <p className="whitespace-pre-wrap"><span className="text-white/40">Caption:</span> {script.caption}</p>
            <p className="text-brand-400">{script.hashtags.join(" ")}</p>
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
