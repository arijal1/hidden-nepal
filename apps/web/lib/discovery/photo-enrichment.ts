// Photo enrichment: fetch Wikipedia article images for a destination

const UA = "HideoutNepal/1.0 (https://hideoutnepal.com; hello@hideoutnepal.com)";

type WikiMedia = {
  title: string;
  url: string;
  width?: number;
  height?: number;
  caption?: string;
};

// Fetch all images from a Wikipedia article
export async function fetchWikipediaImages(articleTitle: string): Promise<WikiMedia[]> {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(articleTitle)}`;
    const r = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 86400 } });
    if (!r.ok) return [];
    const data = await r.json();
    const items = (data.items ?? []).filter((i: any) => i.type === "image");

    return items.map((i: any) => {
      // Pick the largest available source
      const src = i.srcset?.reduce((biggest: any, cur: any) =>
        (cur.scale ?? 1) > (biggest.scale ?? 1) ? cur : biggest,
        { src: i.srcset?.[0]?.src }
      );
      const rawUrl = src?.src ?? i.srcset?.[0]?.src;
      const fullUrl = rawUrl?.startsWith("//") ? `https:${rawUrl}` : rawUrl;
      // Upgrade thumbnail to larger size where possible
      const upgraded = fullUrl?.replace(/\/\d+px-/, "/1280px-");
      return {
        title: i.title,
        url: upgraded,
        caption: i.caption?.text,
      };
    }).filter((m: WikiMedia) => m.url && isQualityPhoto(m));
  } catch (e) {
    console.error("[Wikipedia images]", e);
    return [];
  }
}

// Filter out icons, logos, maps, flags
function isQualityPhoto(m: WikiMedia): boolean {
  const t = m.title.toLowerCase();
  const blocked = ["logo", "icon", "flag", "coat_of_arms", "commons-logo", "wiktionary", "ambox", "lock-", "edit-", "symbol_"];
  if (blocked.some(b => t.includes(b))) return false;
  // Must be jpg/jpeg/png
  if (!/\.(jpg|jpeg|png)$/i.test(t)) return false;
  return true;
}

// High-level: try to find article from destination name
export async function enrichDestinationPhotos(opts: {
  destinationName: string;
  wikipediaTitle?: string;
  province?: string;
  maxPhotos?: number;
}): Promise<string[]> {
  const max = opts.maxPhotos ?? 6;

  // Try direct article title first
  let title = opts.wikipediaTitle;

  // If no title, search Wikipedia
  if (!title) {
    const searchQuery = `${opts.destinationName}${opts.province ? " " + opts.province : ""} Nepal`;
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchQuery)}&format=json&srlimit=1&origin=*`;
    try {
      const r = await fetch(searchUrl, { headers: { "User-Agent": UA } });
      const data = await r.json();
      title = data.query?.search?.[0]?.title;
    } catch {}
  }

  if (!title) return [];

  const images = await fetchWikipediaImages(title);
  return images.slice(0, max).map(i => i.url);
}

// Convenience wrapper used by admin adventure/festival/trek photo enrichment routes.
export async function findWikipediaPhotos(query: string, maxPhotos = 6): Promise<string[]> {
  return enrichDestinationPhotos({ destinationName: query, maxPhotos });
}
