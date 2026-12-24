// Browser-side Reel renderer: Ken Burns photos + on-screen text + credits end card -> MP4 (or WebM) via MediaRecorder.
// Runs entirely in the admin's browser, so no server video infrastructure is needed.

export type ReelShot = { text: string; seconds: number; imageUrl: string };
export type RenderOpts = { shots: ReelShot[]; credits: string[]; onProgress?: (p: number) => void; music?: { file: Blob; volume: number } };
export type RenderResult = { blob: Blob; mime: string; ext: "mp4" | "webm"; seconds: number };

const W = 1080, H = 1920, FPS = 30, FADE = 0.35, END_CARD_S = 3.2;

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

// Brand look (matches the automatic reels): Lora headline, Fira labels, red accent, bottom scrim, progress bar, logo end card.
const RED = "#c8283c";
let SERIF = 'Georgia, "Times New Roman", serif';
let SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
async function loadBrandFonts() {
  try {
    const cs = getComputedStyle(document.body);
    const lora = cs.getPropertyValue("--font-lora").trim(), fira = cs.getPropertyValue("--font-fira").trim();
    if (lora) SERIF = `${lora}, ${SERIF}`;
    if (fira) SANS = `${fira}, ${SANS}`;
    await Promise.all([document.fonts.load(`700 80px ${SERIF}`), document.fonts.load(`700 32px ${SANS}`)]);
  } catch { /* fall back to system fonts */ }
}

function drawShot(ctx: CanvasRenderingContext2D, img: ImageBitmap, t: number, dur: number, idx: number, text: string, alpha: number) {
  const prog = Math.min(1, Math.max(0, t / dur));
  const zoom = 1.04 + 0.12 * prog; // slow push-in
  const scale = Math.max(W / img.width, H / img.height) * zoom;
  const dw = img.width * scale, dh = img.height * scale;
  const panX = (idx % 2 === 0 ? -1 : 1) * (dw - W) * 0.25 * (prog - 0.5);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, (W - dw) / 2 + panX, (H - dh) / 2, dw, dh);
  // bottom scrim for legibility + light top shade for the brand mark
  const g = ctx.createLinearGradient(0, H * 0.42, 0, H);
  g.addColorStop(0, "rgba(10,15,23,0)"); g.addColorStop(1, "rgba(10,15,23,0.9)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const tg = ctx.createLinearGradient(0, 0, 0, 260);
  tg.addColorStop(0, "rgba(10,15,23,0.45)"); tg.addColorStop(1, "rgba(10,15,23,0)");
  ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 260);
  // headline: centred Lora, slides up as the shot starts (hook is larger)
  const hook = idx === 0;
  const size = hook ? 104 : 80;
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.textBaseline = "top"; ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
  const lines = wrapLines(ctx, text, W - 190).slice(0, 5);
  const lh = size * 1.16, top = (hook ? 1150 : 1210);
  const k = Math.min(1, Math.max(0, (t - 0.1) / 0.28));
  const rise = (1 - k) * 36;
  ctx.globalAlpha = alpha * k;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * lh + rise));
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = RED; ctx.fillRect((W - 150) / 2, top - 60, 150, 9);
  // brand mark
  ctx.textAlign = "left";
  ctx.fillRect(64, 78, 14, 14);
  ctx.font = `700 32px ${SANS}`; ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText("HIDEOUT NEPAL", 94, 64);
  ctx.globalAlpha = 1;
}

function drawEnd(ctx: CanvasRenderingContext2D, credits: string[], logo: ImageBitmap | null) {
  ctx.fillStyle = "#faf7f2"; ctx.fillRect(0, 0, W, H);
  if (logo) { const lw = 820, lh = logo.height * (lw / logo.width); ctx.drawImage(logo, (W - lw) / 2, 300, lw, lh); }
  ctx.textBaseline = "top"; ctx.textAlign = "center";
  ctx.font = `700 82px ${SERIF}`; ctx.fillStyle = "#161b22";
  ctx.fillText("Save this for your", W / 2, 890); ctx.fillText("Nepal list", W / 2, 890 + 96);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect((W - 520) / 2, 1160, 520, 104, 8); ctx.fill();
  ctx.font = `700 46px ${SANS}`; ctx.fillStyle = "#fff";
  ctx.fillText("hideoutnepal.com", W / 2, 1190);
  ctx.font = `500 28px ${SANS}`; ctx.fillStyle = "#6b7280";
  let y = 1560;
  ctx.fillText("Photos: Wikimedia Commons", W / 2, y); y += 40;
  for (const c of credits.slice(0, 5)) for (const l of wrapLines(ctx, c, W - 180).slice(0, 2)) { ctx.fillText(l, W / 2, y); y += 36; }
  ctx.textAlign = "left";
}

export async function renderReel({ shots, credits, onProgress, music }: RenderOpts): Promise<RenderResult> {
  if (!shots.length) throw new Error("No shots");
  const { mime, ext } = pickMime(!!music);
  await loadBrandFonts();
  const imgs = await Promise.all(shots.map((s) => loadBitmap(s.imageUrl)));
  const logo = await loadBitmap("/hideout-logo.png").catch(() => null);
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const starts: number[] = []; let total = 0;
  shots.forEach((s) => { starts.push(total); total += Math.max(2.4, Math.min(4.5, s.seconds || 3.2)); });
  const durs = shots.map((s) => Math.max(2.4, Math.min(4.5, s.seconds || 3.2)));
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
      if (now >= total) { drawEnd(ctx, credits, logo); }
      else {
        let i = starts.findIndex((s, k) => now >= s && now < s + durs[k]);
        if (i < 0) i = shots.length - 1;
        const local = now - starts[i];
        // crossfade: draw previous shot underneath during the fade-in
        if (i > 0 && local < FADE) drawShot(ctx, imgs[i - 1], durs[i - 1] + local, durs[i - 1], i - 1, shots[i - 1].text, 1);
        drawShot(ctx, imgs[i], local, durs[i], i, shots[i].text, i > 0 ? Math.min(1, local / FADE) : 1);
        ctx.fillStyle = RED; ctx.fillRect(0, 0, W * (now / total), 12); // progress bar
      }
      onProgress?.(now / full);
      requestAnimationFrame(frame);
    };
    frame();
  });
  src?.stop(); rec.stop(); await done; await audioCtx?.close();
  imgs.forEach((b) => b.close()); logo?.close();
  return { blob: new Blob(chunks, { type: mime.split(";")[0] }), mime, ext, seconds: full };
}
