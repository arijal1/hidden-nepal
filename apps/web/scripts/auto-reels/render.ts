// Server-side Reel renderer: 1080x1920, 30fps (ffmpeg).
// Look: brand fonts (Lora/Fira), bottom scrim, hook shot with larger type, text that slides in, slow push-in/out,
// a red progress bar and a small "HIDEOUT NEPAL" mark, then a branded end card with the logo, one CTA and the photo credits.
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const W = 1080, H = 1920, FPS = 30, FADE = 0.35, END_SECS = 3.2;
const RED = "0xc8283c";
const FONT_DIR = process.env.REEL_FONT_DIR ?? join(process.cwd(), "scripts", "auto-reels", "fonts");
const SERIF = join(FONT_DIR, "Lora-Bold.ttf");
const SANS = join(FONT_DIR, "FiraSans-Bold.ttf");
const SANS_MED = join(FONT_DIR, "FiraSans-Medium.ttf");
const LOGO = process.env.REEL_LOGO ?? join(process.cwd(), "public", "hideout-logo.png");

export type RenderShot = { image: string; text: string; seconds: number };

function ff(args: string[]) {
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: ["ignore", "inherit", "inherit"] });
}

function wrap(t: string, max: number): string {
  const words = t.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) { if (cur) lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.join("\n");
}

const AUDIO_DIR = join(process.cwd(), "scripts", "auto-reels", "audio");

function resolveCustomAudio(): string | null {
  const envAudio = process.env.REEL_AUDIO?.trim();
  if (envAudio) {
    if (envAudio.toLowerCase() === "silent") return "silent";
    if (existsSync(envAudio)) return envAudio;
  }
  for (const name of ["ambient.mp3", "ambient.m4a", "ambient.wav"]) {
    const candidate = join(AUDIO_DIR, name);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

// Synthesize a warm D-major pentatonic singing-bowl-inspired stereo ambient bed using native
// ffmpeg filters (fast C implementation, zero external licensing dependencies, gentle breathing LFOs).
function synthesizeAmbientTrack(durationSec: number, outFile: string) {
  const dur = durationSec.toFixed(2);
  const fadeInDur = Math.min(1.2, Math.max(0.4, durationSec * 0.12)).toFixed(2);
  const fadeOutDur = Math.min(1.6, Math.max(0.5, durationSec * 0.15)).toFixed(2);
  const fadeOutStart = Math.max(0, durationSec - Number(fadeOutDur)).toFixed(2);
  const vol = process.env.REEL_AUDIO_VOLUME?.trim() || "4dB";
  // 5-voice harmonic chord (D3, A3, D4, E4, A4) with subtle left/right detuning for wide stereo warmth.
  const fc = [
    `sine=f=146.83:r=44100:d=${dur},tremolo=f=0.13:d=0.35,volume=1.0[l0]`,
    `sine=f=220.00:r=44100:d=${dur},tremolo=f=0.17:d=0.38,volume=0.72[l1]`,
    `sine=f=293.66:r=44100:d=${dur},tremolo=f=0.11:d=0.45,volume=0.48[l2]`,
    `sine=f=329.63:r=44100:d=${dur},tremolo=f=0.19:d=0.50,volume=0.34[l3]`,
    `sine=f=440.00:r=44100:d=${dur},tremolo=f=0.23:d=0.55,volume=0.22[l4]`,
    `[l0][l1][l2][l3][l4]amix=inputs=5:normalize=0[lm]`,
    `sine=f=147.25:r=44100:d=${dur},tremolo=f=0.14:d=0.35,volume=1.0[r0]`,
    `sine=f=219.55:r=44100:d=${dur},tremolo=f=0.16:d=0.38,volume=0.72[r1]`,
    `sine=f=294.15:r=44100:d=${dur},tremolo=f=0.12:d=0.45,volume=0.48[r2]`,
    `sine=f=329.15:r=44100:d=${dur},tremolo=f=0.21:d=0.50,volume=0.34[r3]`,
    `sine=f=439.40:r=44100:d=${dur},tremolo=f=0.22:d=0.55,volume=0.22[r4]`,
    `[r0][r1][r2][r3][r4]amix=inputs=5:normalize=0[rm]`,
    `[lm][rm]amerge=inputs=2,lowpass=f=900,aecho=0.8:0.88:110|240:0.32|0.20,volume=${vol},afade=t=in:st=0:d=${fadeInDur},afade=t=out:st=${fadeOutStart}:d=${fadeOutDur},aformat=sample_rates=44100:channel_layouts=stereo[a]`,
  ].join(";");
  ff(["-filter_complex", fc, "-map", "[a]", "-t", dur, "-c:a", "aac", "-b:a", "128k", outFile]);
}

export function renderReel(dir: string, shots: RenderShot[], credits: string[], out: string) {
  mkdirSync(dir, { recursive: true });

  // One bottom scrim (dark gradient) reused by every shot, plus a soft top shade for the brand mark.
  const scrim = join(dir, "scrim.png");
  ff(["-f", "lavfi", "-i", `color=c=black:s=${W}x${H},format=rgba,geq=r=0:g=0:b=0:a='255*(0.82*pow(max(0\\,(Y/${H}-0.42)/0.58)\\,1.35)+0.35*max(0\\,1-Y/${H}*7))'`, "-frames:v", "1", scrim]);

  const segs: string[] = [];
  const durs: number[] = [];
  shots.forEach((s, i) => {
    const hook = i === 0;
    const d = Math.min(4.5, Math.max(2.4, s.seconds || 3.2)) + FADE;
    const txt = join(dir, `t${i}.txt`);
    writeFileSync(txt, wrap(s.text, hook ? 15 : 18));
    const frames = Math.round(d * FPS);
    const zoom = i % 2 === 0 ? "min(zoom+0.0009,1.14)" : "if(eq(on,1),1.14,max(zoom-0.0009,1.0))";
    const size = hook ? 104 : 80;
    const slide = `(1-min(1,max(0,(t-0.1)/0.28)))*36`;
    const fc = [
      `[0:v]scale=1620:2880:force_original_aspect_ratio=increase,crop=1620:2880,` +
        `zoompan=z='${zoom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=${FPS},` +
        `eq=contrast=1.07:saturation=1.2:brightness=0.015[bg]`,
      `[bg][1:v]overlay[sh]`,
      `[sh]drawbox=x=(iw-150)/2:y=${hook ? 1090 : 1150}:w=150:h=9:color=${RED}@1:t=fill,` +
        `drawtext=fontfile=${SERIF}:textfile=${txt}:fontcolor=white:fontsize=${size}:line_spacing=${hook ? 16 : 12}:text_align=center:` +
        `x=(w-text_w)/2:y='${hook ? 1150 : 1210}+${slide}':alpha='min(1,max(0,(t-0.1)/0.28))':shadowcolor=black@0.55:shadowx=0:shadowy=5,` +
        `drawbox=x=64:y=78:w=14:h=14:color=${RED}@1:t=fill,` +
        `drawtext=fontfile=${SANS}:text='HIDEOUT NEPAL':fontcolor=white@0.92:fontsize=32:x=94:y=64:shadowcolor=black@0.5:shadowx=0:shadowy=2,` +
        `format=yuv420p[v]`,
    ].join(";");
    const seg = join(dir, `s${i}.mp4`);
    ff(["-i", s.image, "-i", scrim, "-filter_complex", fc, "-map", "[v]", "-frames:v", String(frames), "-r", String(FPS),
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-an", seg]);
    segs.push(seg); durs.push(d);
  });

  // Branded end card: paper background, logo, one CTA, credits.
  const ctaTxt = join(dir, "cta.txt"), credTxt = join(dir, "cred.txt");
  writeFileSync(ctaTxt, "Save this for your\nNepal list");
  writeFileSync(credTxt, ["Photos: Wikimedia Commons", ...credits.slice(0, 5).map((c) => wrap(c, 46))].join("\n"));
  const endSeg = join(dir, "end.mp4");
  const logoOk = existsSync(LOGO);
  const endInputs = ["-f", "lavfi", "-t", String(END_SECS + FADE), "-i", `color=c=0xfaf7f2:s=${W}x${H}:r=${FPS}`, ...(logoOk ? ["-i", LOGO] : [])];
  const endBase = logoOk ? `[0:v][1:v]overlay=x=(W-w)/2:y=300[b]` : `[0:v]null[b]`;
  const logoScale = logoOk ? `[1:v]scale=820:-1[l0];[0:v][l0]overlay=x=(W-w)/2:y=300[b]` : `[0:v]null[b]`;
  void endBase;
  ff([...endInputs, "-filter_complex",
    `${logoScale};[b]drawtext=fontfile=${SERIF}:textfile=${ctaTxt}:fontcolor=0x161b22:fontsize=82:line_spacing=14:text_align=center:x=(w-text_w)/2:y=890,` +
    `drawbox=x=(iw-520)/2:y=1160:w=520:h=104:color=${RED}@1:t=fill,` +
    `drawtext=fontfile=${SANS}:text='hideoutnepal.com':fontcolor=white:fontsize=46:x=(w-text_w)/2:y=1190,` +
    `drawtext=fontfile=${SANS_MED}:textfile=${credTxt}:fontcolor=0x6b7280:fontsize=28:line_spacing=10:text_align=center:x=(w-text_w)/2:y=1560,format=yuv420p[v]`,
    "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-t", String(END_SECS + FADE), endSeg]);
  segs.push(endSeg); durs.push(END_SECS + FADE);

  const inputs = segs.flatMap((s) => ["-i", s]);
  let filter = "";
  let prev = "[0:v]";
  let len = durs[0];
  for (let j = 1; j < segs.length; j++) {
    const off = (len - FADE).toFixed(2);
    filter += `${prev}[${j}:v]xfade=transition=fade:duration=${FADE}:offset=${off}[x${j}];`;
    prev = `[x${j}]`; len = len + durs[j] - FADE;
  }
  // red progress bar along the very top (not on the end card)
  const bodyLen = (len - (END_SECS + FADE)).toFixed(2);
  filter += `color=c=${RED}:s=${W}x12:r=${FPS}[bar];${prev}[bar]overlay=x='min(0,-W+W*t/${bodyLen})':y=0:enable='lte(t,${bodyLen})'[v]`;

  const lenStr = len.toFixed(2);
  const fadeInDur = Math.min(1.2, Math.max(0.4, len * 0.12)).toFixed(2);
  const fadeOutDur = Math.min(1.6, Math.max(0.5, len * 0.15)).toFixed(2);
  const fadeOutStart = Math.max(0, len - Number(fadeOutDur)).toFixed(2);
  const audioIdx = segs.length;
  const customAudio = resolveCustomAudio();

  let audioInputs: string[];
  let audioMap = `${audioIdx}:a`;
  let audioCodecArgs = ["-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2"];

  if (customAudio === "silent") {
    audioInputs = ["-f", "lavfi", "-t", lenStr, "-i", "anullsrc=r=44100:cl=stereo"];
  } else if (customAudio) {
    const vol = process.env.REEL_AUDIO_VOLUME?.trim() || "0.35";
    audioInputs = ["-stream_loop", "-1", "-t", lenStr, "-i", customAudio];
    filter += `;[${audioIdx}:a]volume=${vol},afade=t=in:st=0:d=${fadeInDur},afade=t=out:st=${fadeOutStart}:d=${fadeOutDur},aformat=sample_rates=44100:channel_layouts=stereo[a]`;
    audioMap = "[a]";
  } else {
    const ambientPath = join(dir, "ambient.m4a");
    synthesizeAmbientTrack(len, ambientPath);
    audioInputs = ["-i", ambientPath];
    audioCodecArgs = ["-c:a", "copy"];
  }

  ff([...inputs, ...audioInputs, "-filter_complex", filter,
    "-map", "[v]", "-map", audioMap, "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p", "-r", String(FPS),
    ...audioCodecArgs, "-shortest", "-movflags", "+faststart", out]);
  return len;
}
