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
// We proxy through wsrv.nl (free, no auth) to crop to 1080x1080 square JPG — always valid.
function igSafeImageUrl(originalUrl: string): string {
  if (!originalUrl) return originalUrl;
  const params = new URLSearchParams({
    url: originalUrl,
    w: "1080",
    h: "1080",
    fit: "cover",
    a: "attention",   // crop using salience detection
    output: "jpg",
    q: "85",
  });
  return `https://wsrv.nl/?${params.toString()}`;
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
  if (!cr.ok) throw new Error(`IG container create failed: ${await cr.text()}`);
  const container = await cr.json();
  if (!container.id) throw new Error(`IG container had no id: ${JSON.stringify(container)}`);

  // Step 2: Publish the container
  const publishUrl = `${API_BASE}/${igId()}/media_publish`;
  const publishBody = new URLSearchParams({
    creation_id: container.id,
    access_token: token(),
  });
  const pr = await fetch(publishUrl, { method: "POST", body: publishBody });
  if (!pr.ok) throw new Error(`IG publish failed: ${await pr.text()}`);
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
  const params = new URLSearchParams({ url: opts.imageUrl, w: "1080", h: "1920", fit: "cover", a: "attention", output: "jpg", q: "85" });
  const safeUrl = `https://wsrv.nl/?${params.toString()}`;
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
