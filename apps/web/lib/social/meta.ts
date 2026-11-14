// lib/social/meta.ts — Facebook Page + Instagram publisher

const API_BASE = "https://graph.facebook.com/v25.0";

function token(): string {
  const t = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  if (!t) throw new Error("FACEBOOK_PAGE_ACCESS_TOKEN not configured");
  return t;
}

function pageId(): string {
  const id = process.env.FACEBOOK_PAGE_ID;
  if (!id) throw new Error("FACEBOOK_PAGE_ID not configured");
  return id;
}

function igId(): string {
  const id = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
  if (!id) throw new Error("INSTAGRAM_BUSINESS_ACCOUNT_ID not configured");
  return id;
}


// Instagram requires: HTTPS, jpg, dimensions between 4:5 and 1.91:1, max 8MB.
// We proxy through our own /api/image-proxy to crop to 1080x1080 square JPG — always valid.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";
function igSafeImageUrl(originalUrl: string, w = 1080, h = 1080): string {
  if (!originalUrl) return originalUrl;
  // If already a Hideout Nepal URL (OG generator or image-proxy), use directly — already proper JPEG at right dimensions
  if (originalUrl.startsWith(SITE_URL) || originalUrl.startsWith("https://hideoutnepal.com")) {
    return originalUrl;
  }
  return `${SITE_URL}/api/image-proxy?url=${encodeURIComponent(originalUrl)}&w=${w}&h=${h}`;
}

// ─── FACEBOOK PAGE ────────────────────────────────────
export type FbPostResult = { id: string; post_id?: string; url: string };

export async function postToFacebookPage(opts: {
  message: string;
  link?: string;
  imageUrl?: string;
}): Promise<FbPostResult> {
  // If image provided, post as photo with caption (better engagement)
  if (opts.imageUrl) {
    const url = `${API_BASE}/${pageId()}/photos`;
    const body = new URLSearchParams({
      url: opts.imageUrl,
      caption: opts.link ? `${opts.message}\n\n${opts.link}` : opts.message,
      access_token: token(),
    });
    const r = await fetch(url, { method: "POST", body });
    if (!r.ok) throw new Error(`FB photo post failed: ${await r.text()}`);
    const data = await r.json();
    return {
      id: data.id,
      post_id: data.post_id,
      url: `https://www.facebook.com/${data.post_id ?? data.id}`,
    };
  }

  // Text-only or text + link
  const url = `${API_BASE}/${pageId()}/feed`;
  const params: Record<string, string> = {
    message: opts.message,
    access_token: token(),
  };
  if (opts.link) params.link = opts.link;

  const r = await fetch(url, { method: "POST", body: new URLSearchParams(params) });
  if (!r.ok) throw new Error(`FB feed post failed: ${await r.text()}`);
  const data = await r.json();
  return {
    id: data.id,
    post_id: data.id,
    url: `https://www.facebook.com/${data.id}`,
  };
}

/**
 * Poll IG container until it's FINISHED processing.
 * IG needs to fetch and process the image_url before publish. If we call /media_publish too soon,
 * we get error code 9007: "Media is not ready for publishing".
 */
async function waitForIgContainerReady(containerId: string, maxAttempts: number = 15, intervalMs: number = 2000): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const r = await fetch(`${API_BASE}/${containerId}?fields=status_code&access_token=${token()}`);
      if (r.ok) {
        const { status_code } = await r.json();
        if (status_code === "FINISHED") return;
        if (status_code === "ERROR" || status_code === "EXPIRED") {
          throw new Error(`IG container status: ${status_code}`);
        }
      }
    } catch (e) {
      // Continue polling on transient errors
    }
    await new Promise((res) => setTimeout(res, intervalMs));
  }
  throw new Error(`IG container did not reach FINISHED state after ${maxAttempts * intervalMs / 1000}s`);
}

// ─── INSTAGRAM FEED ───────────────────────────────────
export type IgPostResult = { id: string; permalink?: string };

export async function postToInstagramFeed(opts: {
  imageUrl: string;
  caption: string;
}): Promise<IgPostResult> {
  const safeUrl = igSafeImageUrl(opts.imageUrl);
  // Step 1: Create media container
  const containerUrl = `${API_BASE}/${igId()}/media`;
  const containerBody = new URLSearchParams({
    image_url: safeUrl,
    caption: opts.caption,
    access_token: token(),
  });
  const cr = await fetch(containerUrl, { method: "POST", body: containerBody });
  if (!cr.ok) {
    const errBody = await cr.text();
    console.error("[IG container error]", errBody);
    throw new Error(`IG container create failed: ${errBody}`);
  }
  const container = await cr.json();
  if (!container.id) throw new Error(`IG container had no id: ${JSON.stringify(container)}`);

  // Step 2: Publish the container
  const publishUrl = `${API_BASE}/${igId()}/media_publish`;
  const publishBody = new URLSearchParams({
    creation_id: container.id,
    access_token: token(),
  });
  const pr = await fetch(publishUrl, { method: "POST", body: publishBody });
  if (!pr.ok) {
    const errBody = await pr.text();
    console.error("[IG publish error]", errBody);
    throw new Error(`IG publish failed: ${errBody}`);
  }
  const published = await pr.json();

  // Get permalink
  let permalink: string | undefined;
  try {
    const linkRes = await fetch(`${API_BASE}/${published.id}?fields=permalink&access_token=${token()}`);
    if (linkRes.ok) {
      const lj = await linkRes.json();
      permalink = lj.permalink;
    }
  } catch {}

  return { id: published.id, permalink };
}

// ─── INSTAGRAM STORY ──────────────────────────────────
export async function postToInstagramStory(opts: {
  imageUrl: string;
}): Promise<IgPostResult> {
  // Stories: 9:16 portrait (1080x1920)
  const safeUrl = igSafeImageUrl(opts.imageUrl, 1080, 1920);
  const containerUrl = `${API_BASE}/${igId()}/media`;
  const containerBody = new URLSearchParams({
    image_url: safeUrl,
    media_type: "STORIES",
    access_token: token(),
  });
  const cr = await fetch(containerUrl, { method: "POST", body: containerBody });
  if (!cr.ok) throw new Error(`IG story container failed: ${await cr.text()}`);
  const container = await cr.json();

  const publishUrl = `${API_BASE}/${igId()}/media_publish`;
  const publishBody = new URLSearchParams({
    creation_id: container.id,
    access_token: token(),
  });
  const pr = await fetch(publishUrl, { method: "POST", body: publishBody });
  if (!pr.ok) throw new Error(`IG story publish failed: ${await pr.text()}`);
  const published = await pr.json();

  return { id: published.id };
}

// ─── INSTAGRAM CAROUSEL ───────────────────────────────
export async function postToInstagramCarousel(opts: {
  imageUrls: string[];  // 2-10 image URLs
  caption: string;
}): Promise<IgPostResult> {
  if (opts.imageUrls.length < 2 || opts.imageUrls.length > 10) {
    throw new Error(`IG carousel needs 2-10 slides (got ${opts.imageUrls.length})`);
  }

  // Step 1: Create child media containers in PARALLEL (much faster than sequential)
  const childResults = await Promise.all(opts.imageUrls.map(async (imgUrl) => {
    const safeUrl = imgUrl.startsWith("https://hideoutnepal.com") || imgUrl.startsWith(SITE_URL)
      ? imgUrl
      : igSafeImageUrl(imgUrl);
    const containerUrl = `${API_BASE}/${igId()}/media`;
    const body = new URLSearchParams({
      image_url: safeUrl,
      is_carousel_item: "true",
      access_token: token(),
    });
    const r = await fetch(containerUrl, { method: "POST", body });
    if (!r.ok) {
      const errBody = await r.text();
      throw new Error(`IG carousel child create failed: ${errBody}`);
    }
    const data = await r.json();
    if (!data.id) throw new Error(`No id from child container: ${JSON.stringify(data)}`);
    return data.id as string;
  }));
  const childIds = childResults;
  // Each child must finish processing before the carousel container can reference it
  await Promise.all(childIds.map((id) => waitForIgContainerReady(id)));

  // Step 2: Create the carousel container with all children
  const carouselUrl = `${API_BASE}/${igId()}/media`;
  const carouselBody = new URLSearchParams({
    media_type: "CAROUSEL",
    children: childIds.join(","),
    caption: opts.caption,
    access_token: token(),
  });
  const cr = await fetch(carouselUrl, { method: "POST", body: carouselBody });
  if (!cr.ok) {
    const errBody = await cr.text();
    console.error("[IG carousel container error]", errBody);
    throw new Error(`IG carousel container failed: ${errBody}`);
  }
  const container = await cr.json();
  await waitForIgContainerReady(container.id);

  // Step 3: Publish the carousel
  const publishUrl = `${API_BASE}/${igId()}/media_publish`;
  const publishBody = new URLSearchParams({
    creation_id: container.id,
    access_token: token(),
  });
  const pr = await fetch(publishUrl, { method: "POST", body: publishBody });
  if (!pr.ok) {
    const errBody = await pr.text();
    console.error("[IG carousel publish error]", errBody);
    throw new Error(`IG carousel publish failed: ${errBody}`);
  }
  const published = await pr.json();

  // Get permalink
  let permalink: string | undefined;
  try {
    const linkRes = await fetch(`${API_BASE}/${published.id}?fields=permalink&access_token=${token()}`);
    if (linkRes.ok) {
      const lj = await linkRes.json();
      permalink = lj.permalink;
    }
  } catch {}

  return { id: published.id, permalink };
}


// ─── FACEBOOK MULTI-PHOTO POST ────────────────────────
export async function postToFacebookAlbum(opts: { imageUrls: string[]; message: string }): Promise<FbPostResult> {
  if (opts.imageUrls.length < 2 || opts.imageUrls.length > 10) throw new Error(`FB multi-photo needs 2-10 images (got ${opts.imageUrls.length})`);
  const ids = await Promise.all(opts.imageUrls.map(async (u) => {
    const r = await fetch(`${API_BASE}/${pageId()}/photos`, {
      method: "POST",
      body: new URLSearchParams({ url: u, published: "false", access_token: token() }),
    });
    if (!r.ok) throw new Error(`FB photo upload failed: ${await r.text()}`);
    return (await r.json()).id as string;
  }));
  const body = new URLSearchParams({ message: opts.message, access_token: token() });
  ids.forEach((id, i) => body.set(`attached_media[${i}]`, JSON.stringify({ media_fbid: id })));
  const r = await fetch(`${API_BASE}/${pageId()}/feed`, { method: "POST", body });
  if (!r.ok) throw new Error(`FB album post failed: ${await r.text()}`);
  const data = await r.json();
  return { id: data.id, post_id: data.id, url: `https://www.facebook.com/${data.id}` };
}
