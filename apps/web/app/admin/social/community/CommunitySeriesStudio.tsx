"use client";

import { useMemo, useState } from "react";
import { FactCheckPanel } from "@/components/admin/FactCheckPanel";
import {
  COMMUNITY_CHANNELS,
  COMMUNITY_SERIES,
  entityPublicUrl,
  type CommunityChannelId,
  type CommunityEntityType,
  type CommunitySeriesId,
} from "@/lib/social/community-series";

export interface EntityOption {
  slug: string;
  name: string;
  meta?: string;
}

export interface WeeklyPick {
  label: string;
  reason: string;
  entityType: CommunityEntityType;
  slug: string;
  name: string;
  series: CommunitySeriesId;
  channel: CommunityChannelId;
  communityName: string;
}

export interface CommunityLogItem {
  id: string;
  entityType: string;
  entitySlug: string;
  entityName: string;
  platform: string;
  title: string;
  series: string;
  publishedAt: string | null;
  postUrl: string | null;
  communityName: string;
}

type GeneratedDraft = {
  title: string;
  body: string;
  followUpComment: string;
  photoQuery: string;
  factsUsed: string[];
};

type Photo = {
  url: string;
  pageUrl: string;
  credit: string;
  license: string;
  shareAlike: boolean;
};

const ENTITY_LABELS: Record<CommunityEntityType, string> = {
  destination: "Destination",
  trek: "Trek",
  festival: "Festival",
  adventure: "Adventure",
};

export function CommunitySeriesStudio({
  entities,
  initialHistory,
  weeklyPicks,
}: {
  entities: Record<CommunityEntityType, EntityOption[]>;
  initialHistory: CommunityLogItem[];
  weeklyPicks: WeeklyPick[];
}) {
  const [entityType, setEntityType] = useState<CommunityEntityType>("destination");
  const [slug, setSlug] = useState<string>(entities.destination[0]?.slug ?? "");
  const [series, setSeries] = useState<CommunitySeriesId>("beyond_ktm");
  const [channel, setChannel] = useState<CommunityChannelId>("reddit");
  const [communityName, setCommunityName] = useState<string>(COMMUNITY_CHANNELS[0].defaultCommunity);

  const [draft, setDraft] = useState<GeneratedDraft | null>(null);
  const [pageUrl, setPageUrl] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");

  const [allowed, setAllowed] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [chosenPhoto, setChosenPhoto] = useState<Photo | null>(null);

  const [postUrl, setPostUrl] = useState("");
  const [logging, setLogging] = useState(false);
  const [logMsg, setLogMsg] = useState("");
  const [history, setHistory] = useState<CommunityLogItem[]>(initialHistory);

  const currentList = entities[entityType] ?? [];
  const channelDef = useMemo(() => COMMUNITY_CHANNELS.find((c) => c.id === channel) ?? COMMUNITY_CHANNELS[0], [channel]);
  const seriesDef = useMemo(() => COMMUNITY_SERIES.find((s) => s.id === series) ?? COMMUNITY_SERIES[0], [series]);

  const postsLast30d = useMemo(() => {
    const cutoff = Date.now() - 30 * 864e5;
    return history.filter((h) => h.publishedAt && new Date(h.publishedAt).getTime() >= cutoff).length;
  }, [history]);

  async function api(url: string, init?: RequestInit) {
    const r = await fetch(url, init);
    const t = await r.text();
    let j: any = null;
    try {
      j = JSON.parse(t);
    } catch {}
    if (!r.ok || !j) throw new Error(j?.error ?? `Request failed (${r.status})`);
    return j;
  }

  function handleEntityTypeChange(next: CommunityEntityType) {
    setEntityType(next);
    const first = entities[next]?.[0]?.slug ?? "";
    setSlug(first);
    // Pick the most natural default series for this content type.
    const natural = COMMUNITY_SERIES.find((s) => s.recommendedFor.includes(next));
    if (natural) setSeries(natural.id);
  }

  function handleChannelChange(next: CommunityChannelId) {
    setChannel(next);
    const def = COMMUNITY_CHANNELS.find((c) => c.id === next);
    if (def) setCommunityName(def.defaultCommunity);
  }

  async function generate(override?: {
    entityType: CommunityEntityType;
    slug: string;
    series: CommunitySeriesId;
    channel: CommunityChannelId;
    communityName: string;
  }) {
    const targetType = override?.entityType ?? entityType;
    const targetSlug = override?.slug ?? slug;
    const targetSeries = override?.series ?? series;
    const targetChannel = override?.channel ?? channel;
    const targetCommunity = override?.communityName ?? communityName;

    if (!targetSlug) {
      setErr("Pick a published place first.");
      return;
    }

    if (override) {
      setEntityType(targetType);
      setSlug(targetSlug);
      setSeries(targetSeries);
      setChannel(targetChannel);
      setCommunityName(targetCommunity);
    }

    setBusy(true);
    setErr("");
    setLogMsg("");
    setDraft(null);
    setAllowed(false);
    setPhotos([]);
    setChosenPhoto(null);
    setPostUrl("");

    try {
      const j = await api("/api/admin/social/community-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          entityType: targetType,
          slug: targetSlug,
          series: targetSeries,
          channel: targetChannel,
          communityName: targetCommunity,
        }),
      });
      setDraft(j.post);
      setPageUrl(j.pageUrl ?? entityPublicUrl(targetType, targetSlug));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function findPhotos() {
    if (!draft?.photoQuery) return;
    setPhotoBusy(true);
    setErr("");
    try {
      const j = await api(`/api/admin/social/photos?q=${encodeURIComponent(draft.photoQuery)}`);
      setPhotos(j.photos ?? []);
      if (j.photos?.[0]) setChosenPhoto(j.photos[0]);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setErr("Clipboard permission denied.");
    }
  }

  async function logPosted() {
    if (!draft || !slug) return;
    setLogging(true);
    setLogMsg("");
    setErr("");
    try {
      const j = await api("/api/admin/social/community-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log",
          entityType,
          slug,
          series,
          channel,
          communityName,
          title: draft.title,
          body: draft.body,
          postUrl: postUrl.trim() || undefined,
          photoUrl: chosenPhoto?.url,
        }),
      });
      const row = j.logged;
      if (row) {
        setHistory((prev) => [
          {
            id: row.id,
            entityType: row.entity_type,
            entitySlug: row.entity_slug,
            entityName: row.entity_name,
            platform: row.platform,
            title: row.title,
            series: row.template ?? series,
            publishedAt: row.published_at,
            postUrl: row.platform_post_url ?? null,
            communityName: row.engagement_data?.community_name ?? communityName,
          },
          ...prev,
        ]);
      }
      setLogMsg("Logged to weekly series history.");
      setPostUrl("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLogging(false);
    }
  }

  async function removeLog(id: string) {
    if (!window.confirm("Remove this entry from the weekly series log?")) return;
    try {
      await api(`/api/admin/social/community-post?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setHistory((prev) => prev.filter((h) => h.id !== id));
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const wordCount = draft ? draft.body.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="max-w-5xl space-y-8 text-white">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-400">Growth · Option 2</p>
          <h1 className="font-display text-2xl sm:text-3xl text-white mt-1">Weekly community post series</h1>
          <p className="text-sm text-white/70 mt-1 max-w-2xl">
            Value-first posts for Reddit, Facebook Nepal travel groups, and your newsletter. Strictly grounded in Hideout Nepal&apos;s database, fact-checked before posting, with anti-spam link handling.
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          <div className="rounded border border-white/15 bg-base-900 px-3.5 py-2">
            <p className="text-white/60 uppercase tracking-wider text-[10px]">Posted (30d)</p>
            <p className="font-display text-xl text-white mt-0.5">{postsLast30d}</p>
          </div>
          <div className="rounded border border-white/15 bg-base-900 px-3.5 py-2">
            <p className="text-white/60 uppercase tracking-wider text-[10px]">Last posted</p>
            <p className="text-sm text-white mt-1">
              {history[0]?.publishedAt
                ? new Date(history[0].publishedAt).toLocaleDateString("en-AU", { dateStyle: "medium" })
                : "None yet"}
            </p>
          </div>
        </div>
      </div>

      {/* This week's suggested picks */}
      {weeklyPicks.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/65">Suggested picks for this week</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {weeklyPicks.map((p) => (
              <button
                key={`${p.entityType}:${p.slug}`}
                type="button"
                disabled={busy}
                onClick={() => generate(p)}
                className="text-left rounded-lg border border-white/15 bg-base-900 p-4 hover:border-brand-400/70 hover:bg-white/[0.04] transition-colors disabled:opacity-50"
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-brand-400">
                  <span>{p.label}</span>
                  <span className="text-white/60">{p.communityName}</span>
                </div>
                <p className="font-display text-lg text-white mt-1 truncate">{p.name}</p>
                <p className="text-xs text-white/65 mt-1">{p.reason}</p>
                <p className="text-xs text-brand-300 mt-3">Generate post →</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Generator controls */}
      <section className="rounded-lg border border-white/15 bg-base-900 p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-white/65 uppercase tracking-wider">Content type</span>
            <select
              value={entityType}
              onChange={(e) => handleEntityTypeChange(e.target.value as CommunityEntityType)}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
            >
              {(Object.keys(ENTITY_LABELS) as CommunityEntityType[]).map((t) => (
                <option key={t} value={t}>
                  {ENTITY_LABELS[t]} ({entities[t]?.length ?? 0})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs lg:col-span-2">
            <span className="text-white/65 uppercase tracking-wider">Place / topic</span>
            <select
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
            >
              {currentList.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}{item.meta ? ` — ${item.meta}` : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-white/65 uppercase tracking-wider">Series format</span>
            <select
              value={series}
              onChange={(e) => setSeries(e.target.value as CommunitySeriesId)}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
            >
              {COMMUNITY_SERIES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
          <label className="space-y-1 text-xs">
            <span className="text-white/65 uppercase tracking-wider">Channel</span>
            <select
              value={channel}
              onChange={(e) => handleChannelChange(e.target.value as CommunityChannelId)}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
            >
              {COMMUNITY_CHANNELS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-white/65 uppercase tracking-wider">Subreddit / group</span>
            <input
              type="text"
              value={communityName}
              onChange={(e) => setCommunityName(e.target.value)}
              list="community-presets"
              placeholder={channelDef.defaultCommunity}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
            />
            <datalist id="community-presets">
              {channelDef.presets.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>

          <button
            type="button"
            disabled={busy || !slug}
            onClick={() => generate()}
            className="rounded bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
          >
            {busy ? "Writing from DB…" : "Generate weekly post"}
          </button>
        </div>

        <div className="rounded border border-white/10 bg-base-950/60 px-3.5 py-2.5 text-xs text-white/75 space-y-1">
          <p><span className="text-white font-medium">{seriesDef.label}:</span> {seriesDef.tagline}</p>
          <p><span className="text-gold-400 font-medium">{channelDef.label} link rule:</span> {channelDef.linkPolicy}</p>
        </div>

        {err && <p className="text-sm text-red-400">{err}</p>}
      </section>

      {/* Draft editor + fact-check + photo credit + log */}
      {draft && (
        <section className="rounded-lg border border-white/15 bg-base-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-brand-400">{communityName} · {seriesDef.label}</p>
              <a href={pageUrl} target="_blank" rel="noreferrer" className="text-xs text-white/65 hover:text-white underline">
                {pageUrl}
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copy("all", `${draft.title}\n\n${draft.body}`)}
                className="rounded border border-white/20 px-3 py-1.5 text-xs hover:bg-white/[0.06]"
              >
                {copied === "all" ? "✓ Copied title + body" : "Copy title + body"}
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="uppercase tracking-wider text-white/65">Title ({draft.title.length} chars)</label>
              <button type="button" onClick={() => copy("title", draft.title)} className="text-brand-300 hover:text-brand-200">
                {copied === "title" ? "✓ Copied" : "Copy title"}
              </button>
            </div>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => { setDraft({ ...draft, title: e.target.value }); setAllowed(false); }}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
            />
          </div>

          {/* Body */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="uppercase tracking-wider text-white/65">Post body ({wordCount} words)</label>
              <button type="button" onClick={() => copy("body", draft.body)} className="text-brand-300 hover:text-brand-200">
                {copied === "body" ? "✓ Copied" : "Copy body"}
              </button>
            </div>
            <textarea
              rows={9}
              value={draft.body}
              onChange={(e) => { setDraft({ ...draft, body: e.target.value }); setAllowed(false); }}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm leading-relaxed text-white"
            />
          </div>

          {/* Follow-up comment */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="uppercase tracking-wider text-white/65">
                {channel === "reddit"
                  ? "Optional follow-up comment (post ONLY if someone asks for a link)"
                  : channel === "facebook_group"
                  ? "First comment with link"
                  : "Social teaser"}
              </label>
              <button type="button" onClick={() => copy("comment", draft.followUpComment)} className="text-brand-300 hover:text-brand-200">
                {copied === "comment" ? "✓ Copied" : "Copy comment"}
              </button>
            </div>
            <textarea
              rows={2}
              value={draft.followUpComment}
              onChange={(e) => setDraft({ ...draft, followUpComment: e.target.value })}
              className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white/90"
            />
          </div>

          {/* Facts used */}
          {draft.factsUsed.length > 0 && (
            <div className="rounded border border-white/10 bg-base-950/60 p-3 text-xs space-y-1">
              <p className="uppercase tracking-wider text-white/60">DB facts referenced</p>
              <ul className="list-disc pl-4 space-y-0.5 text-white/80">
                {draft.factsUsed.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </div>
          )}

          {/* Fact check against DB */}
          <FactCheckPanel
            key={`${entityType}:${slug}:${draft.title.slice(0, 20)}`}
            slug={slug}
            entityType={entityType}
            texts={[draft.title, draft.body]}
            onChange={setAllowed}
          />

          {/* Optional Wikimedia Commons photo + credit */}
          <div className="rounded border border-white/10 p-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="uppercase tracking-wider text-white/65">Optional Wikimedia Commons photo (CC0 / PD / CC BY)</p>
                <p className="text-white/55 mt-0.5">Query: {draft.photoQuery}</p>
              </div>
              <button
                type="button"
                disabled={photoBusy}
                onClick={findPhotos}
                className="rounded border border-white/20 px-3 py-1.5 hover:bg-white/[0.06] disabled:opacity-50"
              >
                {photoBusy ? "Searching Commons…" : photos.length ? "Refresh photos" : "Find Wikimedia photo"}
              </button>
            </div>
            {photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {photos.slice(0, 4).map((p) => {
                  const active = chosenPhoto?.url === p.url;
                  return (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setChosenPhoto(p)}
                      className={`text-left rounded overflow-hidden border ${active ? "border-brand-400" : "border-white/15 opacity-80 hover:opacity-100"}`}
                    >
                      <img src={p.url} alt={p.credit} className="h-24 w-full object-cover" />
                      <p className="p-1.5 text-[10px] text-white/80 truncate">{p.license} · {p.credit}</p>
                    </button>
                  );
                })}
              </div>
            )}
            {chosenPhoto && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-base-950/70 px-3 py-2">
                <span className="text-white/80 truncate">Photo: {chosenPhoto.credit} ({chosenPhoto.license}, Wikimedia Commons)</span>
                <div className="flex gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => copy("credit", `Photo: ${chosenPhoto.credit} (${chosenPhoto.license}, Wikimedia Commons)`)}
                    className="text-brand-300 hover:text-brand-200"
                  >
                    {copied === "credit" ? "✓ Copied" : "Copy credit"}
                  </button>
                  <a href={chosenPhoto.url} target="_blank" rel="noreferrer" className="text-white/70 hover:text-white underline">
                    Open image
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Log as posted */}
          <div className="border-t border-white/10 pt-4 flex flex-wrap items-end gap-3">
            <label className="flex-1 min-w-[220px] space-y-1 text-xs">
              <span className="text-white/65 uppercase tracking-wider">Live thread URL (optional, after you post it)</span>
              <input
                type="url"
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://www.reddit.com/r/solotravel/comments/..."
                className="w-full rounded border border-white/15 bg-base-950 px-3 py-2 text-sm text-white"
              />
            </label>
            <button
              type="button"
              disabled={!allowed || logging}
              onClick={logPosted}
              className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              {logging ? "Saving…" : "Log as posted"}
            </button>
          </div>
          {logMsg && <p className="text-xs text-emerald-400">✓ {logMsg}</p>}
        </section>
      )}

      {/* Weekly history log */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/65">
          Weekly series log ({history.length})
        </h2>
        <div className="rounded-lg border border-white/15 bg-base-900 divide-y divide-white/10">
          {history.length === 0 && (
            <p className="p-4 text-sm text-white/65">No community posts logged yet. Pick one of this week&apos;s suggestions above to start your cadence.</p>
          )}
          {history.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="text-white font-medium truncate">{item.title}</p>
                <p className="text-xs text-white/65 mt-0.5">
                  {item.communityName} · {item.entityName} ({item.entityType}) ·{" "}
                  {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString("en-AU", { dateStyle: "medium" }) : ""}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs shrink-0">
                {item.postUrl && (
                  <a href={item.postUrl} target="_blank" rel="noreferrer" className="text-brand-300 hover:text-brand-200 underline">
                    Open thread →
                  </a>
                )}
                <button type="button" onClick={() => removeLog(item.id)} className="text-white/50 hover:text-red-400">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
