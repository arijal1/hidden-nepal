// TikTok Content Posting API: OAuth, token refresh, and video upload (inbox draft or direct post).
import { createAdminClient } from "@/lib/supabase/server";

const API = "https://open.tiktokapis.com";
const SITE = "https://hideoutnepal.com";
export const TIKTOK_REDIRECT = `${SITE}/api/admin/tiktok/callback`;
export const TIKTOK_SCOPES = process.env.TIKTOK_SCOPES ?? "user.info.basic,video.upload,video.publish";

const clean = (v?: string) => (v ?? "").trim().replace(/^["']|["']$/g, "").trim();
export const tiktokKeyHint = () => { const k = clean(process.env.TIKTOK_CLIENT_KEY); return k ? `${k.slice(0, 2)}…${k.slice(-3)} (${k.length} chars${k.length !== (process.env.TIKTOK_CLIENT_KEY ?? "").length ? ", had stray spaces/quotes - now trimmed" : ""})` : "empty"; };
const key = () => { const k = clean(process.env.TIKTOK_CLIENT_KEY); if (!k) throw new Error("TIKTOK_CLIENT_KEY not configured"); return k; };
const secret = () => { const k = clean(process.env.TIKTOK_CLIENT_SECRET); if (!k) throw new Error("TIKTOK_CLIENT_SECRET not configured"); return k; };
export const tiktokConfigured = () => !!(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);

export function tiktokAuthUrl(state: string): string {
  const p = new URLSearchParams({ client_key: key(), scope: TIKTOK_SCOPES, response_type: "code", redirect_uri: TIKTOK_REDIRECT, state });
  return `https://www.tiktok.com/v2/auth/authorize/?${p}`;
}

type TokenResp = { access_token?: string; refresh_token?: string; expires_in?: number; refresh_expires_in?: number; open_id?: string; scope?: string; error?: string; error_description?: string };

async function saveToken(t: TokenResp) {
  if (!t.access_token) throw new Error(`TikTok auth failed: ${t.error_description ?? t.error ?? "no token"}`);
  const now = Date.now();
  await createAdminClient().from("social_tokens").upsert({
    provider: "tiktok", open_id: t.open_id ?? null, access_token: t.access_token, refresh_token: t.refresh_token ?? null,
    expires_at: new Date(now + (t.expires_in ?? 86400) * 1000).toISOString(),
    refresh_expires_at: t.refresh_expires_in ? new Date(now + t.refresh_expires_in * 1000).toISOString() : null,
    scope: t.scope ?? null, updated_at: new Date().toISOString(),
  });
}

async function tokenCall(params: Record<string, string>): Promise<TokenResp> {
  const r = await fetch(`${API}/v2/oauth/token/`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: key(), client_secret: secret(), ...params }),
  });
  return (await r.json()) as TokenResp;
}

export async function tiktokExchangeCode(code: string) {
  await saveToken(await tokenCall({ code, grant_type: "authorization_code", redirect_uri: TIKTOK_REDIRECT }));
}

export async function tiktokConnection(): Promise<{ connected: boolean; scope?: string; expiresAt?: string }> {
  const { data } = await createAdminClient().from("social_tokens").select("scope,refresh_expires_at,expires_at").eq("provider", "tiktok").maybeSingle();
  if (!data) return { connected: false };
  return { connected: !data.refresh_expires_at || new Date(data.refresh_expires_at) > new Date(), scope: data.scope ?? undefined, expiresAt: data.refresh_expires_at ?? undefined };
}

async function accessToken(): Promise<string> {
  const db = createAdminClient();
  const { data } = await db.from("social_tokens").select("*").eq("provider", "tiktok").maybeSingle();
  if (!data) throw new Error("TikTok is not connected. Use Connect TikTok in Reel Studio.");
  if (data.expires_at && new Date(data.expires_at).getTime() > Date.now() + 120_000) return data.access_token;
  if (!data.refresh_token) throw new Error("TikTok session expired. Reconnect TikTok.");
  const t = await tokenCall({ grant_type: "refresh_token", refresh_token: data.refresh_token });
  await saveToken({ ...t, open_id: t.open_id ?? data.open_id });
  return t.access_token!;
}

async function tt(path: string, token: string, body?: unknown) {
  const r = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (j?.error?.code && j.error.code !== "ok") throw new Error(`TikTok: ${j.error.code}${j.error.message ? ` - ${j.error.message}` : ""}`);
  return j.data ?? {};
}

export type TikTokMode = "inbox" | "direct";

/** Downloads the rendered MP4 and pushes it to TikTok. inbox = draft in the TikTok app (add trending audio, then post). direct = post via API (private until the app is audited). */
export async function tiktokPublishVideo(opts: { videoUrl: string; caption: string; mode: TikTokMode }): Promise<{ publishId: string; privacy?: string }> {
  const token = await accessToken();
  const vr = await fetch(opts.videoUrl);
  if (!vr.ok) throw new Error(`Could not read the video (${vr.status})`);
  const buf = Buffer.from(await vr.arrayBuffer());
  const size = buf.length;
  if (size > 64 * 1024 * 1024) throw new Error("Video is over 64 MB");

  const source_info = { source: "FILE_UPLOAD", video_size: size, chunk_size: size, total_chunk_count: 1 };
  let init: { publish_id?: string; upload_url?: string };
  let privacy: string | undefined;
  if (opts.mode === "inbox") {
    init = await tt("/v2/post/publish/inbox/video/init/", token, { source_info });
  } else {
    const ci = await tt("/v2/post/publish/creator_info/query/", token);
    const opts2: string[] = ci.privacy_level_options ?? [];
    privacy = opts2.includes("PUBLIC_TO_EVERYONE") ? "PUBLIC_TO_EVERYONE" : opts2.includes("SELF_ONLY") ? "SELF_ONLY" : opts2[0];
    init = await tt("/v2/post/publish/video/init/", token, {
      post_info: { title: opts.caption.slice(0, 2200), privacy_level: privacy, disable_duet: false, disable_comment: false, disable_stitch: false, video_cover_timestamp_ms: 1000 },
      source_info,
    });
  }
  if (!init.upload_url || !init.publish_id) throw new Error("TikTok did not return an upload URL");
  const up = await fetch(init.upload_url, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(size), "Content-Range": `bytes 0-${size - 1}/${size}` },
    body: new Uint8Array(buf),
  });
  if (!up.ok) throw new Error(`TikTok upload failed (${up.status}): ${(await up.text()).slice(0, 200)}`);
  return { publishId: init.publish_id, privacy };
}

export async function tiktokStatus(publishId: string): Promise<{ status: string; reason?: string }> {
  const d = await tt("/v2/post/publish/status/fetch/", await accessToken(), { publish_id: publishId });
  return { status: d.status ?? "UNKNOWN", reason: d.fail_reason };
}
