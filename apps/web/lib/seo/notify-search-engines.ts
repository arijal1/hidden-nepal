// lib/seo/notify-search-engines.ts
// Notify search engines that URLs have been added/updated.
// Uses IndexNow (Bing, Yandex, Seznam) — free, no auth required.

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";
const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

/**
 * Submit URLs to IndexNow protocol.
 * Returns the response or null if not configured / failed.
 * Non-blocking — does not throw on errors.
 */
export async function submitToIndexNow(urls: string[]): Promise<{ ok: boolean; status?: number; error?: string }> {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return { ok: false, error: "INDEXNOW_KEY not configured" };
  if (urls.length === 0) return { ok: true };

  // IndexNow accepts up to 10,000 URLs per request
  const urlList = urls.slice(0, 10000).map((u) => u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? u : "/" + u}`);

  try {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        host: SITE_HOST,
        key,
        keyLocation: `${SITE_URL}/${key}.txt`,
        urlList,
      }),
    });
    return { ok: r.ok, status: r.status };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? "unknown" };
  }
}

/**
 * Convenience: notify a single URL.
 */
export async function notifyUrl(url: string) {
  return submitToIndexNow([url]);
}

/**
 * Notify search engines + revalidate sitemap.
 * Safe to await or fire-and-forget.
 */
export async function notifyContentChange(opts: {
  type: "destination" | "trek" | "adventure" | "festival";
  slug: string;
}): Promise<void> {
  const path = `/${opts.type}s/${opts.slug}`;
  // Fire IndexNow + listing URL + sitemap together
  await submitToIndexNow([
    path,
    `/${opts.type}s`,
    "/sitemap.xml",
  ]).catch(() => null);
}
