// Server-side Reel renderer: 1080x1920, 30fps, Ken Burns + crossfades + on-screen text + credits end card (ffmpeg).
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const W = 1080, H = 1920, FPS = 30, FADE = 0.5, END_SECS = 3;
const FONT = process.env.REEL_FONT ?? "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";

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

export function renderReel(dir: string, shots: RenderShot[], credits: string[], out: string) {
  mkdirSync(dir, { recursive: true });
  const segs: string[] = [];
  const durs: number[] = [];
  shots.forEach((s, i) => {
    const d = Math.min(6, Math.max(2, s.seconds || 4)) + FADE; // extra so the crossfade does not eat the shot
    const txt = join(dir, `t${i}.txt`);
    writeFileSync(txt, wrap(s.text, 22));
    const frames = Math.round(d * FPS);
    const dir_ = i % 2 === 0 ? "min(zoom+0.0007,1.12)" : "if(eq(on,1),1.12,max(zoom-0.0007,1.0))";
    const vf = [
      `scale=1620:2880:force_original_aspect_ratio=increase`, `crop=1620:2880`,
      `zoompan=z='${dir_}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=${FPS}`,
      `drawbox=x=60:y=1380:w=10:h=260:color=0x10b981@1:t=fill`,
      `drawtext=fontfile=${FONT}:textfile=${txt}:fontcolor=white:fontsize=64:line_spacing=14:x=96:y=1380:shadowcolor=black@0.7:shadowx=3:shadowy=3`,
      `format=yuv420p`,
    ].join(",");
    const seg = join(dir, `s${i}.mp4`);
    ff(["-i", s.image, "-vf", vf, "-frames:v", String(frames), "-r", String(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-an", seg]);
    segs.push(seg); durs.push(d);
  });
  // end card
  const endTxt = join(dir, "end.txt");
  writeFileSync(endTxt, ["Hideout Nepal", "hideoutnepal.com", "", "Photos: Wikimedia Commons", ...credits.slice(0, 6).map((c) => wrap(c, 34))].join("\n"));
  const endSeg = join(dir, "end.mp4");
  ff(["-f", "lavfi", "-t", String(END_SECS + FADE), "-i", `color=c=0x0a0f17:s=${W}x${H}:r=${FPS}`,
    "-vf", `drawtext=fontfile=${FONT}:textfile=${endTxt}:fontcolor=white:fontsize=40:line_spacing=18:x=80:y=(h-text_h)/2,format=yuv420p`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", endSeg]);
  segs.push(endSeg); durs.push(END_SECS + FADE);

  const inputs = segs.flatMap((s) => ["-i", s]);
  let filter = "";
  let prev = "[0:v]";
  let len = durs[0];
  for (let j = 1; j < segs.length; j++) {
    const off = (len - FADE).toFixed(2);
    const lab = j === segs.length - 1 ? "[v]" : `[x${j}]`;
    filter += `${prev}[${j}:v]xfade=transition=fade:duration=${FADE}:offset=${off}${lab};`;
    prev = lab; len = len + durs[j] - FADE;
  }
  filter = filter.replace(/;$/, "");
  ff([...inputs, "-f", "lavfi", "-t", len.toFixed(2), "-i", "anullsrc=r=44100:cl=stereo", "-filter_complex", filter,
    "-map", "[v]", "-map", `${segs.length}:a`, "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", out]);
  return len;
}
