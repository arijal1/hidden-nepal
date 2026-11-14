"use client";

import { useEffect, useState } from "react";
import { renderReel } from "@/lib/social/render-reel-client";
import { createClient } from "@/lib/supabase/client";
import { FactCheckPanel } from "@/components/admin/FactCheckPanel";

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
  const [video, setVideo] = useState<{ url: string; ext: string; seconds: number; blob: Blob } | null>(null);
  const [renderErr, setRenderErr] = useState("");
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [musicVol, setMusicVol] = useState(0.6);
  const [musicCredit, setMusicCredit] = useState("");
  const [captionBody, setCaptionBody] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [plats, setPlats] = useState({ instagram: true, facebook: true, tiktok: false });
  const [ttMode, setTtMode] = useState<"inbox" | "direct">("inbox");
  const [tt, setTt] = useState<{ configured: boolean; connected: boolean } | null>(null);
  const [ttNote, setTtNote] = useState("");
  useEffect(() => {
    fetch("/api/admin/tiktok/status").then((r) => r.json()).then(setTt).catch(() => {});
    const q = new URLSearchParams(window.location.search).get("tiktok");
    if (q) setTtNote(q === "connected" ? "✓ TikTok connected" : `TikTok: ${q}`);
  }, []);
  const [shareToFeed, setShareToFeed] = useState(true);
  const [linkComment, setLinkComment] = useState(true);
  const [pubLog, setPubLog] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [when, setWhen] = useState("");

  async function generate() {
    setBusy(true); setErr(""); setScript(null); setPhotos({}); setChosen({}); setVideo(null); setAllowed(false);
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

  const placeName = destinations.find((d) => d.slug === slug)?.name ?? "";
  const compact = placeName.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
  const SUGGESTED = [
    ...(compact ? [`#${compact}`, `#${compact}nepal`] : []),
    "#nepal", "#visitnepal", "#nepaltravel", "#travelnepal", "#explorenepal", "#incrediblenepal", "#nepaltourism",
    "#himalayas", "#hiddengems", "#offthebeatenpath", "#traveltok", "#reelsnepal", "#nepalreels", "#naturephotography", "#wanderlust",
  ];
  const toggleTag = (t: string) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  const creditLine = "Photos: Wikimedia Commons (credits in the last frame)";
  const finalCaption = `${captionBody.trim()}\n\n${creditLine}${musicCredit.trim() ? `\nMusic: ${musicCredit.trim()}` : ""}\n\n${tags.join(" ")}`.trim();
  const firstComment = `Plan your trip to ${placeName}: https://hideoutnepal.com/destinations/${slug}?utm_source=instagram&utm_medium=reel&utm_campaign=organic`;

  async function jpost(url: string, body: unknown) {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch {}
    if (!r.ok || !j) throw new Error(j?.error ?? `Request failed (${r.status})`);
    return j;
  }

  async function publishReel() {
    if (!video || video.ext !== "mp4") return;
    const platforms = (Object.keys(plats) as (keyof typeof plats)[]).filter((k) => plats[k]);
    if (!platforms.length) { setPubLog(["Pick a platform"]); return; }
    const metaPlatforms = platforms.filter((p) => p !== "tiktok");
    if (!window.confirm(`Publish this Reel now to ${platforms.join(" + ")}? It goes live immediately.`)) return;
    setPublishing(true); setPubLog(["Uploading video…"]);
    const say = (m: string) => setPubLog((l) => [...l, m]);
    try {
      const up = await jpost("/api/admin/social/reel-upload-url", {});
      const { error } = await createClient().storage.from("reels").uploadToSignedUrl(up.path, up.token, video.blob, { contentType: "video/mp4" });
      if (error) throw new Error("Upload failed: " + error.message);
      say("✓ Uploaded. Sending to Meta…");
      const st = await jpost("/api/admin/social/publish-reel", { action: "start", slug, series: script?.pillar, videoUrl: up.publicUrl, caption: finalCaption, platforms: metaPlatforms, shareToFeed });
      if (plats.tiktok) {
        try {
          const t = await jpost("/api/admin/social/tiktok-publish", { slug, videoUrl: up.publicUrl, caption: finalCaption, mode: ttMode, series: script?.pillar });
          say(t.mode === "inbox" ? "✓ TikTok: sent to your TikTok inbox. Open TikTok, add trending audio and post." : `✓ TikTok: submitted${t.privacy === "SELF_ONLY" ? " (private until the app is audited)" : ""}.`);
        } catch (e) { say(`✗ TikTok: ${(e as Error).message}`); }
      }
      if (st.fb) say(st.fb.ok ? `✓ Facebook: ${st.fb.url}` : `✗ Facebook: ${st.fb.error}`);
      if (st.igContainerId) {
        say("Instagram is processing the video (usually 30–90 s)…");
        for (let i = 0; i < 45; i++) {
          await new Promise((r) => setTimeout(r, 4000));
          const s2 = await jpost("/api/admin/social/publish-reel", { action: "ig-status", slug, series: script?.pillar, igContainerId: st.igContainerId, caption: finalCaption, videoUrl: up.publicUrl, firstComment: linkComment ? firstComment : "" });
          if (s2.error) { say(`✗ Instagram: ${s2.error}`); break; }
          if (s2.published) { say(`✓ Instagram: ${s2.url ?? "published"}`); if (s2.commentErr) say(`(first comment failed: ${s2.commentErr})`); break; }
          if (i === 44) say("Instagram is still processing. Check the account in a few minutes; it may still publish.");
        }
      }
    } catch (e) { say(`✗ ${(e as Error).message}`); } finally { setPublishing(false); }
  }

  async function scheduleReel() {
    if (!video || video.ext !== "mp4" || !when) { setPubLog(["Render an MP4 and pick a date/time"]); return; }
    const platforms = (Object.keys(plats) as (keyof typeof plats)[]).filter((k) => plats[k]);
    setPublishing(true); setPubLog(["Uploading video…"]);
    try {
      const up = await jpost("/api/admin/social/reel-upload-url", {});
      const { error } = await createClient().storage.from("reels").uploadToSignedUrl(up.path, up.token, video.blob, { contentType: "video/mp4" });
      if (error) throw new Error("Upload failed: " + error.message);
      const j = await jpost("/api/admin/social/schedule", { type: "reel", slug, caption: finalCaption, platforms, when: new Date(when).toISOString(),
        reel: { videoUrl: up.publicUrl, firstComment: linkComment ? firstComment : "", shareToFeed, series: script?.pillar, tiktokMode: ttMode } });
      setPubLog([`✓ Scheduled for ${new Date(j.scheduled_for).toLocaleString()} (see Calendar)`]);
    } catch (e) { setPubLog([`✗ ${(e as Error).message}`]); } finally { setPublishing(false); }
  }

  async function render() {
    if (!script) return;
    setRendering(true); setRenderErr(""); setProgress(0); setVideo(null);
    try {
      const shots = script.shots.map((sh, i) => ({ text: i === 0 ? script.hook : sh.onScreenText, seconds: sh.seconds, imageUrl: chosen[i]?.url }));
      if (shots.some((x) => !x.imageUrl)) throw new Error("Every shot needs a photo. Use Find photos on the shots marked 'no photo'.");
      const credits = Object.values(chosen).filter((p, i, a) => a.findIndex((x) => x.url === p.url) === i).map((p) => p.credit);
      const r = await renderReel({ shots: shots as { text: string; seconds: number; imageUrl: string }[], credits, onProgress: setProgress, music: musicFile ? { file: musicFile, volume: musicVol } : undefined });
      setVideo({ url: URL.createObjectURL(r.blob), ext: r.ext, seconds: r.seconds, blob: r.blob });
      setCaptionBody(script.caption); setTags(script.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)));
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
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2">🎵 Music (optional, royalty-free only)
                <input type="file" accept="audio/*" onChange={(e) => setMusicFile(e.target.files?.[0] ?? null)} />
              </label>
              {musicFile && (
                <>
                  <label className="flex items-center gap-2">Volume <input type="range" min={0.1} max={1} step={0.05} value={musicVol} onChange={(e) => setMusicVol(parseFloat(e.target.value))} /></label>
                  <input value={musicCredit} onChange={(e) => setMusicCredit(e.target.value)} placeholder="Music credit (e.g. Track by Artist, licence)" className="w-72 rounded border border-white/15 bg-base-900 px-2 py-1" />
                </>
              )}
            </div>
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
                <p className="text-xs text-white/40">{musicFile ? "Music is mixed in. Check the licence allows social media use." : "No music selected: the Reel is silent. Pick a royalty-free track above, or post from the app to use trending audio."}</p>

                <div className="space-y-3 border-t border-white/10 pt-3">
                  <p className="text-xs uppercase tracking-widest text-brand-400">Publish</p>
                  <textarea value={captionBody} onChange={(e) => setCaptionBody(e.target.value)} rows={3} className="w-full rounded-lg border border-white/15 bg-base-900 p-2 text-sm" placeholder="Caption" />
                  <div>
                    <p className="mb-1 text-xs text-white/50">Hashtags ({tags.length}). 5–10 targeted tags work best; Instagram allows up to 30.</p>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(new Set([...tags, ...SUGGESTED])).map((t) => (
                        <button key={t} onClick={() => toggleTag(t)} className={`rounded-full border px-2 py-0.5 text-xs ${tags.includes(t) ? "border-emerald-500 bg-emerald-500/20 text-emerald-300" : "border-white/15 text-white/50 hover:bg-white/[0.06]"}`}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <FactCheckPanel slug={slug} onChange={setAllowed} texts={[script.hook, ...script.shots.map((x) => x.onScreenText), captionBody]} />
                  <p className="text-xs text-white/50">
                    {tt && !tt.configured ? "TikTok: add TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in Vercel to enable." : tt?.connected ? "TikTok connected." : <a href="/api/admin/tiktok/connect" className="underline text-brand-400">Connect TikTok</a>} {ttNote}
                  </p>
                  <details className="text-xs text-white/50"><summary className="cursor-pointer">Final caption preview</summary><pre className="mt-1 whitespace-pre-wrap">{finalCaption}</pre></details>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={plats.instagram} onChange={(e) => setPlats({ ...plats, instagram: e.target.checked })} /> Instagram</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={plats.facebook} onChange={(e) => setPlats({ ...plats, facebook: e.target.checked })} /> Facebook</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={plats.tiktok} disabled={!tt?.connected} onChange={(e) => setPlats({ ...plats, tiktok: e.target.checked })} /> TikTok</label>
                    {plats.tiktok && (
                      <select value={ttMode} onChange={(e) => setTtMode(e.target.value as "inbox" | "direct")} className="rounded border border-white/15 bg-base-900 px-1 py-0.5">
                        <option value="inbox">Send to TikTok inbox (add trending audio, post in app)</option>
                        <option value="direct">Direct post (private until app audited)</option>
                      </select>
                    )}
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={shareToFeed} onChange={(e) => setShareToFeed(e.target.checked)} /> Also show on Instagram feed</label>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={linkComment} onChange={(e) => setLinkComment(e.target.checked)} /> Post trip link as first comment</label>
                  </div>
                  <button onClick={publishReel} disabled={publishing || video.ext !== "mp4" || !allowed} title={allowed ? "" : "Run the fact-check first"} className="rounded bg-emerald-500 px-4 py-2 text-sm font-medium hover:bg-emerald-600 disabled:opacity-50">{publishing ? "Working…" : "Publish Reel now"}</button>
                  <span className="mx-2 text-xs text-white/40">or</span>
                  <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="rounded border border-white/15 bg-base-900 px-2 py-1 text-xs" />
                  <button onClick={scheduleReel} disabled={publishing || video.ext !== "mp4" || !allowed || !when} title={video.ext !== "mp4" ? "Needs an MP4 render" : !allowed ? "Run the fact-check first" : !when ? "Pick a date and time" : ""} className="ml-2 rounded border border-white/20 px-3 py-2 text-xs hover:bg-white/[0.06] disabled:opacity-50">Schedule</button>
                  {(video.ext !== "mp4" || !allowed || !when) && <p className="mt-1 text-xs text-amber-400">{video.ext !== "mp4" ? "Publish and Schedule need an MP4: this browser rendered WebM, so use desktop Chrome." : !allowed ? "Publish and Schedule are locked until the fact-check above passes (or you tick the override)." : "Pick a date and time to enable Schedule."}</p>}
                  {pubLog.map((m, i) => <p key={i} className={`break-all text-xs ${m.startsWith("✓") ? "text-emerald-400" : m.startsWith("✗") ? "text-red-400" : "text-white/50"}`}>{m}</p>)}
                </div>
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
