// Browser-side Reel renderer: Ken Burns photos + on-screen text + credits end card -> MP4 (or WebM) via MediaRecorder.
// Runs entirely in the admin's browser, so no server video infrastructure is needed.

export type ReelShot = { text: string; seconds: number; imageUrl: string };
export type RenderOpts = { shots: ReelShot[]; credits: string[]; onProgress?: (p: number) => void; music?: { file: Blob; volume: number } };
export type RenderResult = { blob: Blob; mime: string; ext: "mp4" | "webm"; seconds: number };

const W = 1080, H = 1920, FPS = 30, FADE = 0.35, END_CARD_S = 2.5;

function pickMime(withAudio: boolean): { mime: string; ext: "mp4" | "webm" } {
  const cands: [string, "mp4" | "webm"][] = [
    ...(withAudio ? ([["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "mp4"], ["video/webm;codecs=vp9,opus", "webm"]] as [string, "mp4" | "webm"][]) : []),
    ["video/mp4;codecs=avc1.42E01E", "mp4"],
    ["video/mp4", "mp4"],
    ["video/webm;codecs=vp9", "webm"],
    ["video/webm", "webm"],
  ];
  for (const [m, e] of cands) if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) return { mime: m, ext: e };
  throw new Error("This browser can't record video. Use Chrome.");
}

// Load via <img crossOrigin> (allowed by img-src) rather than fetch (blocked by connect-src).
async function loadBitmap(url: string): Promise<ImageBitmap> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error("Photo failed to load: " + url.slice(0, 80)));
    img.src = url;
  });
  return createImageBitmap(img);
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxW) cur = t; else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawShot(ctx: CanvasRenderingContext2D, img: ImageBitmap, t: number, dur: number, idx: number, text: string, alpha: number) {
  const prog = Math.min(1, Math.max(0, t / dur));
  const zoom = 1.04 + 0.12 * prog; // slow push-in
  const scale = Math.max(W / img.width, H / img.height) * zoom;
  const dw = img.width * scale, dh = img.height * scale;
  const panX = (idx % 2 === 0 ? -1 : 1) * (dw - W) * 0.25 * (prog - 0.5);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, (W - dw) / 2 + panX, (H - dh) / 2, dw, dh);
  // legibility gradient
  const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
  g.addColorStop(0, "rgba(10,15,23,0)"); g.addColorStop(1, "rgba(10,15,23,0.88)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // text
  const size = idx === 0 ? 92 : 78;
  ctx.font = `800 ${size}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textBaseline = "top"; ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 18;
  const lines = wrapLines(ctx, text, W - 160).slice(0, 5);
  const lh = size * 1.18, top = H - 330 - lines.length * lh;
  const rise = (1 - Math.min(1, t / 0.4)) * 30; // text slides up as the shot starts
  ctx.fillStyle = "#10b981"; ctx.fillRect(80, top - 36 + rise, 90, 6);
  ctx.fillStyle = "#fff";
  lines.forEach((l, i) => ctx.fillText(l, 80, top + i * lh + rise));
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
}

function drawEnd(ctx: CanvasRenderingContext2D, credits: string[]) {
  ctx.fillStyle = "#0a0f17"; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "top";
  ctx.font = `800 84px Inter, system-ui, sans-serif`; ctx.fillStyle = "#fff";
  ctx.fillText("Hideout Nepal", 80, 560);
  ctx.font = `600 40px Inter, system-ui, sans-serif`; ctx.fillStyle = "#10b981";
  ctx.fillText("hideoutnepal.com", 80, 680);
  ctx.font = `500 28px Inter, system-ui, sans-serif`; ctx.fillStyle = "rgba(255,255,255,0.65)";
  let y = 820;
  for (const c of credits.slice(0, 6)) for (const l of wrapLines(ctx, c, W - 160).slice(0, 2)) { ctx.fillText(l, 80, y); y += 38; }
}

export async function renderReel({ shots, credits, onProgress, music }: RenderOpts): Promise<RenderResult> {
  if (!shots.length) throw new Error("No shots");
  const { mime, ext } = pickMime(!!music);
  const imgs = await Promise.all(shots.map((s) => loadBitmap(s.imageUrl)));
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const starts: number[] = []; let total = 0;
  shots.forEach((s) => { starts.push(total); total += Math.max(2, Math.min(6, s.seconds || 4)); });
  const durs = shots.map((s) => Math.max(2, Math.min(6, s.seconds || 4)));
  const full = total + END_CARD_S;

  const stream = canvas.captureStream(FPS);
  let audioCtx: AudioContext | null = null;
  let src: AudioBufferSourceNode | null = null;
  if (music) {
    audioCtx = new AudioContext();
    await audioCtx.resume();
    let buf: AudioBuffer;
    try { buf = await audioCtx.decodeAudioData(await music.file.arrayBuffer()); }
    catch { throw new Error("Couldn't read that audio file. Use an MP3, M4A or WAV."); }
    const dest = audioCtx.createMediaStreamDestination();
    const gain = audioCtx.createGain();
    const vol = Math.max(0, Math.min(1, music.volume));
    const t = audioCtx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.6);
    gain.gain.setValueAtTime(vol, t + Math.max(0.6, full - 1.8));
    gain.gain.linearRampToValueAtTime(0, t + full);
    src = audioCtx.createBufferSource();
    src.buffer = buf; src.loop = true;
    src.connect(gain); gain.connect(dest);
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  }
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<void>((res) => { rec.onstop = () => res(); });
  rec.start(500);
  src?.start();

  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const frame = () => {
      const now = (performance.now() - t0) / 1000;
      if (now >= full) return resolve();
      ctx.fillStyle = "#0a0f17"; ctx.fillRect(0, 0, W, H);
      if (now >= total) { drawEnd(ctx, credits); }
      else {
        let i = starts.findIndex((s, k) => now >= s && now < s + durs[k]);
        if (i < 0) i = shots.length - 1;
        const local = now - starts[i];
        // crossfade: draw previous shot underneath during the fade-in
        if (i > 0 && local < FADE) drawShot(ctx, imgs[i - 1], durs[i - 1] + local, durs[i - 1], i - 1, shots[i - 1].text, 1);
        drawShot(ctx, imgs[i], local, durs[i], i, shots[i].text, i > 0 ? Math.min(1, local / FADE) : 1);
      }
      onProgress?.(now / full);
      requestAnimationFrame(frame);
    };
    frame();
  });
  src?.stop(); rec.stop(); await done; await audioCtx?.close();
  imgs.forEach((b) => b.close());
  return { blob: new Blob(chunks, { type: mime.split(";")[0] }), mime, ext, seconds: full };
}
