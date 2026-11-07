// Wikimedia Commons photo finder with licence filtering and ready-made credit lines.
// Only licences that allow commercial reuse with attribution are returned.

const API = "https://commons.wikimedia.org/w/api.php";
const UA = "HideoutNepalBot/1.0 (https://hideoutnepal.com)";

// Order = preference. CC-BY-SA needs credit and a licence note; share-alike may apply to edited versions.
const ALLOWED: { test: RegExp; code: string; needsCredit: boolean; shareAlike: boolean }[] = [
  { test: /^(cc0|cc-zero|public domain|pd\b)/i, code: "CC0/PD", needsCredit: false, shareAlike: false },
  { test: /^cc[- ]by[- ]\d/i, code: "CC BY", needsCredit: true, shareAlike: false },
  { test: /^cc[- ]by[- ]sa[- ]\d/i, code: "CC BY-SA", needsCredit: true, shareAlike: true },
];

export type CommonsDiag = { files: number; noInfo: number; badMime: number; tooSmall: number; licenseRejected: number; licensesSeen: string[]; queries: string[] };

export type CommonsPhoto = {
  title: string;
  url: string; // high-resolution rendering (up to ~2000px wide)
  width: number;
  height: number;
  pageUrl: string;
  author: string;
  license: string;
  licenseCode: string;
  shareAlike: boolean;
  credit: string; // ready to paste in a caption or end card
};

const strip = (s: string | undefined) =>
  (s ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

function classify(...labels: string[]) {
  for (const raw of labels) {
    const l = raw.trim().replace(/_/g, " ");
    if (!l) continue;
    const hit = ALLOWED.find((a) => a.test.test(l));
    if (hit) return hit;
  }
  return null;
}

async function searchOnce(
  query: string,
  opts: { limit?: number; minWidth?: number; maxWidth?: number } = {},
  diag?: CommonsDiag
): Promise<CommonsPhoto[]> {
  const limit = Math.min(opts.limit ?? 12, 30);
  const minWidth = opts.minWidth ?? 1600;
  const thumb = Math.min(opts.maxWidth ?? 2000, 2400);

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: String(Math.min(limit * 4, 50)), // over-fetch, many fail the licence/size filter
    prop: "imageinfo",
    iiprop: "url|size|extmetadata|mime",
    iiurlwidth: String(thumb),
    format: "json",
    origin: "*",
  });

  const res = await fetch(`${API}?${params}`, { headers: { "User-Agent": UA }, next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`Commons API ${res.status}`);
  const json = (await res.json()) as any;
  const pages: any[] = Object.values(json?.query?.pages ?? {});

  const out: (CommonsPhoto & { rank: number })[] = [];
  if (diag) { diag.files += pages.length; diag.queries.push(`${query} (>=${minWidth}px)`); }
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) { if (diag) diag.noInfo++; continue; }
    if (!/^image\/(jpeg|png|webp)$/.test(info.mime ?? "")) { if (diag) diag.badMime++; continue; }
    if ((info.width ?? 0) < minWidth) { if (diag) diag.tooSmall++; continue; }
    const meta = info.extmetadata ?? {};
    const license = strip(meta.LicenseShortName?.value) || strip(meta.License?.value) || strip(meta.UsageTerms?.value);
    const cls = classify(strip(meta.LicenseShortName?.value), strip(meta.License?.value), strip(meta.UsageTerms?.value));
    if (!cls) {
      if (diag) { diag.licenseRejected++; if (diag.licensesSeen.length < 8 && !diag.licensesSeen.includes(license)) diag.licensesSeen.push(license || "(none)"); }
      continue;
    }
    const author = strip(meta.Artist?.value) || "Unknown author";
    const credit = cls.needsCredit
      ? `Photo: ${author} / Wikimedia Commons, ${license}`
      : `Photo: ${author} / Wikimedia Commons`;
    out.push({
      title: String(p.title ?? "").replace(/^File:/, ""),
      url: info.thumburl ?? info.url,
      width: info.thumbwidth ?? info.width,
      height: info.thumbheight ?? info.height,
      pageUrl: info.descriptionurl,
      author,
      license,
      licenseCode: cls.code,
      shareAlike: cls.shareAlike,
      credit,
      rank: ALLOWED.indexOf(cls),
    });
  }
  out.sort((a, b) => a.rank - b.rank);
  return out.slice(0, limit).map(({ rank, ...rest }) => rest);
}

/**
 * Long, specific queries often match nothing on Commons (every word must match).
 * Try the full query, then shorter versions, and relax the size floor if needed.
 */
export async function searchCommonsPhotos(
  query: string,
  opts: { limit?: number; minWidth?: number; maxWidth?: number } = {},
  diag?: CommonsDiag
): Promise<CommonsPhoto[]> {
  const words = query.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const attempts = Array.from(
    new Set([words.join(" "), words.slice(0, 4).join(" "), words.slice(0, 3).join(" "), words.slice(0, 2).join(" ")].filter(Boolean))
  );
  let lastError: unknown;
  for (const minWidth of [opts.minWidth ?? 1600, 1200]) {
    for (const q of attempts) {
      try {
        const r = await searchOnce(q, { ...opts, minWidth }, diag);
        if (r.length >= 3) return r;
        if (r.length > 0 && q === attempts[attempts.length - 1] && minWidth === 1200) return r;
      } catch (e) {
        lastError = e;
      }
    }
  }
  if (lastError) throw lastError;
  return [];
}
