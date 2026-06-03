"use client";

import { useState, useEffect } from "react";

const PLATFORMS = [
  { id: "pinterest", label: "Pinterest", icon: "📌", color: "text-red-400" },
  { id: "instagram", label: "Instagram", icon: "◉", color: "text-pink-400" },
  { id: "reddit", label: "Reddit", icon: "▼", color: "text-orange-400" },
  { id: "facebook", label: "Facebook", icon: "f", color: "text-blue-400" },
  { id: "youtube_shorts", label: "YT Shorts", icon: "▶", color: "text-red-500" },
  { id: "tiktok", label: "TikTok", icon: "♪", color: "text-violet-400" },
  { id: "x", label: "X", icon: "✕", color: "text-white/60" },
];

const TEMPLATES_UI = [
  { id: "", label: "🎲 Auto-pick (rotate)", desc: "System picks template based on entity + recent variety" },
  { id: "hidden_gem", label: "💎 Hidden Gem Alert", desc: "Insider voice, contrarian, for under-the-radar spots" },
  { id: "did_you_know", label: "❓ Did You Know?", desc: "Surprising fact-led, educational" },
  { id: "best_time", label: "🗓 Best Time To Visit", desc: "Seasonal practical guide" },
  { id: "photo_story", label: "📸 Photo Story", desc: "Vivid, atmospheric, image-led storytelling" },
  { id: "cost_reality", label: "💵 Cost Reality", desc: "Practical transparent pricing" },
  { id: "top_highlights", label: "⚡ Quick Highlights", desc: "Scannable listicle of key reasons" },
  { id: "local_insider", label: "🗣 Local Insider", desc: "First-person voice as if local" },
  { id: "altitude_challenge", label: "⛰ Altitude Challenge", desc: "Physical experience focus" },
];

export function SocialClient({ entities }: { entities: any }) {
  const [tab, setTab] = useState<"generate" | "queue" | "agent">("generate");

  return (
    <div className="min-h-screen bg-base-950 px-5 py-10">
      <div className="max-w-[1200px] mx-auto">
        <header className="mb-8">
          <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2">Admin</p>
          <h1 className="text-white font-display text-3xl md:text-4xl">Social Dashboard</h1>
          <p className="text-white/55 text-sm mt-2">AI-generate platform-specific posts. Review, edit, approve.</p>
        </header>

        <div className="flex gap-1 border-b border-white/[0.08] mb-6">
          {[
            { id: "generate", label: "Generate" },
            { id: "queue", label: "Review Queue" },
            { id: "agent", label: "🤖 Auto-Plan" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                tab === t.id ? "text-brand-400 border-brand-500" : "text-white/45 border-transparent hover:text-white/70"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "generate" && <GenerateTab entities={entities} />}
        {tab === "queue" && <QueueTab />}
        {tab === "agent" && <AgentTab />}
      </div>
    </div>
  );
}

function GenerateTab({ entities }: { entities: any }) {
  const [entityType, setEntityType] = useState<"destination" | "trek" | "adventure" | "festival">("destination");
  const [selectedEntity, setSelectedEntity] = useState<any>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Set<string>>(new Set(["pinterest", "instagram", "reddit"]));
  const [templateId, setTemplateId] = useState<string>("");
  const [useRawImage, setUseRawImage] = useState(false);
  const [asCarousel, setAsCarousel] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const entityList = entities[entityType + "s"] ?? entities[entityType + "s"] ?? [];

  function togglePlatform(p: string) {
    const next = new Set(selectedPlatforms);
    if (next.has(p)) next.delete(p);
    else next.add(p);
    setSelectedPlatforms(next);
  }

  async function generate() {
    if (!selectedEntity || selectedPlatforms.size === 0) return;
    setGenerating(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/social/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType,
          entityId: selectedEntity.id,
          platforms: Array.from(selectedPlatforms),
          templateId: templateId || undefined,
          useRawImage,
          asCarousel,
        }),
      });
      const data = await r.json();
      if (data.success) {
        setMsg(`✓ Generated ${data.generated} drafts. Review them in the Queue tab.`);
      } else {
        setMsg(`✗ ${data.error}`);
      }
    } catch (e: any) {
      setMsg(`✗ ${e.message}`);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Entity type selector */}
      <div className="flex gap-2 flex-wrap">
        {["destination", "trek", "adventure", "festival"].map(t => (
          <button
            key={t}
            onClick={() => { setEntityType(t as any); setSelectedEntity(null); }}
            className={`px-4 py-2 rounded-md text-sm transition-colors ${
              entityType === t ? "bg-brand-500/15 text-brand-400 border border-brand-500/30"
                              : "bg-white/[0.03] text-white/55 border border-white/[0.08] hover:bg-white/[0.06]"
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}s
          </button>
        ))}
      </div>

      {/* Entity grid */}
      <div>
        <p className="text-white/45 text-xs font-mono uppercase tracking-wider mb-2">Pick a {entityType} to generate posts about</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-80 overflow-y-auto">
          {entityList.map((e: any) => (
            <button
              key={e.id}
              onClick={() => setSelectedEntity(e)}
              className={`flex items-center gap-3 p-2 rounded-md border transition-all text-left ${
                selectedEntity?.id === e.id ? "bg-brand-500/10 border-brand-500/40"
                                            : "bg-base-900 border-white/[0.06] hover:border-white/[0.15]"
              }`}
            >
              {e.cover_image_url && <img src={e.cover_image_url} alt="" className="w-10 h-10 object-cover rounded" />}
              <div className="min-w-0">
                <p className="text-white text-xs font-medium truncate">{e.name}</p>
                {e.province && <p className="text-white/35 text-[10px] truncate">{e.province}</p>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Platform selector */}
      {selectedEntity && (
        <div>
          <p className="text-white/45 text-xs font-mono uppercase tracking-wider mb-2">Platforms to generate for</p>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map(p => {
              const active = selectedPlatforms.has(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => togglePlatform(p.id)}
                  className={`px-3 py-1.5 rounded-md text-sm transition-colors border ${
                    active ? "bg-brand-500/15 text-brand-400 border-brand-500/30"
                           : "bg-white/[0.03] text-white/55 border-white/[0.08] hover:bg-white/[0.06]"
                  }`}
                >
                  <span className={p.color + " mr-1"}>{p.icon}</span> {p.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Template picker */}
      {selectedEntity && (
        <div>
          <p className="text-white/45 text-xs font-mono uppercase tracking-wider mb-2">Content template</p>
          <select
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="w-full bg-white/[0.03] border border-white/[0.08] rounded-md px-3 py-2 text-white text-sm focus:border-brand-500 outline-none"
          >
            {TEMPLATES_UI.map(t => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
          {templateId && (
            <p className="text-white/35 text-[11px] mt-1.5 italic">
              {TEMPLATES_UI.find(t => t.id === templateId)?.desc}
            </p>
          )}
          {!templateId && (
            <p className="text-white/35 text-[11px] mt-1.5 italic">
              The system will auto-pick a template based on entity type + variety (avoiding recently-used ones).
            </p>
          )}
        </div>
      )}

      {/* Image style toggle */}
      {selectedEntity && (
        <div>
          <p className="text-white/45 text-xs font-mono uppercase tracking-wider mb-2">Image style</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setUseRawImage(false)}
              className={`flex-1 px-4 py-3 rounded-md border text-sm transition-all ${
                !useRawImage ? "bg-brand-500/15 border-brand-500/40 text-brand-400" : "bg-white/[0.03] border-white/[0.08] text-white/55 hover:bg-white/[0.06]"
              }`}
            >
              🎨 Branded card<span className="block text-[10px] mt-0.5 opacity-60">Photo + text overlay + brand</span>
            </button>
            <button
              type="button"
              onClick={() => setUseRawImage(true)}
              className={`flex-1 px-4 py-3 rounded-md border text-sm transition-all ${
                useRawImage ? "bg-brand-500/15 border-brand-500/40 text-brand-400" : "bg-white/[0.03] border-white/[0.08] text-white/55 hover:bg-white/[0.06]"
              }`}
            >
              📷 Raw photo<span className="block text-[10px] mt-0.5 opacity-60">Just the destination photo</span>
            </button>
          </div>
        </div>
      )}

      {/* Carousel toggle — only for Instagram */}
      {selectedEntity && selectedPlatforms.has("instagram") && (
        <div>
          <p className="text-white/45 text-xs font-mono uppercase tracking-wider mb-2">Instagram format</p>
          <label className="flex items-center gap-3 p-3 rounded-md bg-white/[0.03] border border-white/[0.08] cursor-pointer hover:bg-white/[0.06]">
            <input
              type="checkbox"
              checked={asCarousel}
              onChange={(e) => setAsCarousel(e.target.checked)}
              className="accent-brand-500 w-4 h-4"
            />
            <div className="flex-1">
              <div className="text-white text-sm">📑 Generate as Carousel (5 slides)</div>
              <div className="text-white/40 text-[11px] mt-0.5">Multi-slide swipeable post. Higher engagement on IG. Each slide is a different angle on the destination.</div>
            </div>
          </label>
        </div>
      )}

      {selectedEntity && (
        <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
          <button
            onClick={generate}
            disabled={generating || selectedPlatforms.size === 0}
            className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-6 py-3 rounded-md transition-all disabled:opacity-50"
          >
            {generating ? `Generating ${selectedPlatforms.size} posts…` : `Generate ${selectedPlatforms.size} posts for ${selectedEntity.name}`}
          </button>
        </div>
      )}

      {msg && (
        <div className={`px-4 py-3 rounded-md text-sm ${msg.startsWith("✓") ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" : "bg-red-500/10 border border-red-500/30 text-red-400"}`}>
          {msg}
        </div>
      )}
    </div>
  );
}

function QueueTab() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("draft");
  const [editing, setEditing] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [boards, setBoards] = useState<any[]>([]);
  const [boardChoice, setBoardChoice] = useState<Record<string, string>>({});
  const [publishMsg, setPublishMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/social/pinterest/boards")
      .then(r => r.json())
      .then(d => { if (d.success) setBoards(d.boards); })
      .catch(() => {});
  }, []);

  const [statusFilter, setStatusFilter] = useState<string>("draft");
  async function load() {
    setLoading(true);
    const r = await fetch(`/api/admin/social/queue?status=${statusFilter}`);
    const data = await r.json();
    setPosts(data.posts ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, [statusFilter]);

  async function schedule(post: any, dt: string) {
    if (!dt) return;
    const r = await fetch("/api/admin/social/queue", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: post.id, action: "schedule", scheduledFor: new Date(dt).toISOString() }),
    });
    const data = await r.json();
    if (data.success) {
      setPublishMsg(`✓ Scheduled for ${new Date(dt).toLocaleString()}`);
      load();
    } else {
      setPublishMsg(`✗ ${data.error}`);
    }
  }

  async function refreshEngagement() {
    setPublishMsg("Refreshing engagement metrics...");
    try {
      const r = await fetch("/api/admin/social/refresh-engagement", { method: "POST" });
      const data = await r.json();
      if (data.success) {
        setPublishMsg(`✓ Refreshed ${data.refreshed} posts (${data.errors} errors)`);
        load();
      } else {
        setPublishMsg(`✗ ${data.error}`);
      }
    } catch (e: any) {
      setPublishMsg(`✗ ${e.message}`);
    }
  }

  async function unschedule(post: any) {
    const r = await fetch("/api/admin/social/queue", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: post.id, action: "unschedule" }),
    });
    const data = await r.json();
    if (data.success) {
      setPublishMsg(`✓ Unscheduled`);
      load();
    }
  }

  async function publish(post: any, asStory: boolean = false) {
    const boardId = boardChoice[post.id];
    if (post.platform === "pinterest" && !boardId) {
      setPublishMsg(`✗ Select a board for "${post.title}" first`);
      return;
    }
    setBusy(post.id + (asStory ? "_story" : ""));
    setPublishMsg(null);
    try {
      const r = await fetch("/api/admin/social/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id, boardId, asStory }),
      });
      const data = await r.json();
      if (data.success) {
        const url = data.pinUrl ?? data.postUrl ?? "platform";
        setPublishMsg(`✓ Published to ${data.platform}! ${url}`);
        if (!asStory) setPosts(prev => prev.filter(p => p.id !== post.id));
      } else {
        setPublishMsg(`✗ ${data.error}`);
      }
    } finally {
      setBusy(null);
    }
  }

  async function act(id: string, action: "approve" | "reject") {
    setBusy(id);
    try {
      const body: any = { id, action };
      if (action === "approve") body.edits = editing[id];
      if (action === "reject") body.rejectionReason = prompt("Reason for rejection (optional):") ?? null;
      const r = await fetch("/api/admin/social/queue", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if ((await r.json()).success) {
        setPosts(prev => prev.filter(p => p.id !== id));
      }
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <p className="text-white/45 text-sm">Loading queue…</p>;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {["draft", "approved", "scheduled", "published", "rejected", "failed"].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)} className={`text-xs px-3 py-1 rounded capitalize ${statusFilter === s ? "bg-brand-500/15 text-brand-400" : "bg-white/[0.04] text-white/55"}`}>{s === "scheduled" ? "📅 scheduled" : s}</button>
        ))}
        {statusFilter === "published" && (
          <button onClick={refreshEngagement} className="text-xs px-3 py-1 rounded bg-purple-500/15 text-purple-400 hover:bg-purple-500/25 border border-purple-500/30">
            📊 Refresh engagement
          </button>
        )}
        <button onClick={load} className="ml-auto text-brand-400 hover:text-brand-300 text-xs font-mono">↻ Reload</button>
      </div>
      {publishMsg && (
        <div className={`mb-4 px-4 py-3 rounded-md text-sm ${publishMsg.startsWith("✓") ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" : "bg-red-500/10 border border-red-500/30 text-red-400"}`}>{publishMsg}</div>
      )}

      {posts.length === 0 && (
        <div className="bg-base-900 border border-white/[0.08] rounded-xl p-12 text-center">
          <p className="text-white/40 text-2xl mb-2">📭</p>
          <p className="text-white/65">No drafts. Generate some in the Generate tab.</p>
        </div>
      )}

      <div className="space-y-4">
        {posts.map(p => {
          const plat = PLATFORMS.find(pl => pl.id === p.platform);
          return (
            <div key={p.id} className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
              <div className="flex items-start gap-4 mb-3">
                {p.image_url && <img src={p.image_url} alt="" className="w-20 h-20 object-cover rounded-md" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`${plat?.color} text-lg`}>{plat?.icon}</span>
                    <span className="text-white/45 text-xs font-mono uppercase">{plat?.label}</span>
                    <span className="text-white/35 text-xs">→ {p.entity_name}</span>
                    {p.template && (
                      <span className="bg-purple-500/15 text-purple-400 text-[10px] px-2 py-0.5 rounded font-mono uppercase tracking-wider">
                        {p.template.replace(/_/g, " ")}
                      </span>
                    )}
                    {p.is_carousel && (
                      <span className="bg-pink-500/15 text-pink-400 text-[10px] px-2 py-0.5 rounded font-mono uppercase tracking-wider">
                        📑 carousel · {p.carousel_slides?.length ?? 0} slides
                      </span>
                    )}
                  </div>
                  {p.subreddit && <span className="bg-orange-500/15 text-orange-400 text-[10px] px-2 py-0.5 rounded font-mono">{p.subreddit}</span>}
                  {p.fb_group_suggestion && <span className="bg-blue-500/15 text-blue-400 text-[10px] px-2 py-0.5 rounded font-mono ml-1">{p.fb_group_suggestion}</span>}
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="text-white/40 text-[10px] font-mono uppercase tracking-wider block mb-1">Title</label>
                  <input
                    type="text"
                    defaultValue={p.title}
                    onChange={e => setEditing({ ...editing, [p.id]: { ...editing[p.id], title: e.target.value } })}
                    className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-white/40 text-[10px] font-mono uppercase tracking-wider block mb-1">Caption ({p.caption?.length ?? 0} chars)</label>
                  <textarea
                    defaultValue={p.caption}
                    onChange={e => setEditing({ ...editing, [p.id]: { ...editing[p.id], caption: e.target.value } })}
                    rows={4}
                    className="w-full bg-white/[0.03] border border-white/[0.08] rounded px-3 py-2 text-white text-sm focus:border-brand-500 outline-none"
                  />
                </div>
                {p.hashtags?.length > 0 && (
                  <div>
                    <label className="text-white/40 text-[10px] font-mono uppercase tracking-wider block mb-1">Hashtags</label>
                    <p className="text-brand-400/85 text-xs font-mono break-all">{p.hashtags.map((h: string) => h.startsWith("#") ? h : "#" + h).join(" ")}</p>
                  </div>
                )}
                <p className="text-white/30 text-[10px] font-mono truncate">→ {p.link_url}</p>
              </div>

              <div className="pt-3 mt-3 border-t border-white/[0.06] space-y-2">
                {/* Scheduling */}
                {p.status === "approved" && (
                  <div className="bg-white/[0.02] border border-white/[0.06] rounded p-2.5">
                    {p.scheduled_for ? (
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-white/45 text-[10px] font-mono uppercase">Scheduled</p>
                          <p className="text-emerald-400 text-xs font-mono">📅 {new Date(p.scheduled_for).toLocaleString()}</p>
                          <p className="text-white/35 text-[10px] mt-0.5">
                            {new Date(p.scheduled_for) > new Date() 
                              ? `in ${Math.round((new Date(p.scheduled_for).getTime() - Date.now()) / 60000)} min`
                              : "(due now — will publish next cron run)"}
                          </p>
                        </div>
                        <button onClick={() => unschedule(p)} className="bg-white/[0.04] hover:bg-white/[0.08] text-white/55 border border-white/[0.08] text-[11px] px-2.5 py-1.5 rounded">
                          ✕ Unschedule
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <label className="text-white/45 text-[10px] font-mono uppercase whitespace-nowrap">Schedule:</label>
                        <input
                          type="datetime-local"
                          onChange={(e) => e.target.value && schedule(p, e.target.value)}
                          className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded px-2 py-1.5 text-white text-xs focus:border-brand-500 outline-none"
                          min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                        />
                        <span className="text-white/30 text-[10px]">or publish now ↓</span>
                      </div>
                    )}
                  </div>
                )}
                {p.status === "approved" && p.platform === "pinterest" && (
                  <div className="flex items-center gap-2">
                    <label className="text-white/45 text-[10px] font-mono uppercase">Board:</label>
                    <select
                      value={boardChoice[p.id] ?? ""}
                      onChange={e => setBoardChoice({ ...boardChoice, [p.id]: e.target.value })}
                      className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-xs focus:border-brand-500 outline-none"
                    >
                      <option value="">— pick a board —</option>
                      {boards.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                )}
                <div className="flex gap-2 flex-wrap">
                  {p.status === "draft" && (
                    <>
                      <button onClick={() => act(p.id, "approve")} disabled={busy === p.id} className="bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded disabled:opacity-50">
                        {busy === p.id ? "..." : "✓ Approve"}
                      </button>
                      <button onClick={() => act(p.id, "reject")} disabled={busy === p.id} className="bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 text-sm font-medium px-4 py-2 rounded disabled:opacity-50">
                        ✗ Reject
                      </button>
                    </>
                  )}
                  {p.status === "approved" && p.platform === "pinterest" && (
                    <button onClick={() => publish(p)} disabled={busy === p.id} className="bg-red-500 hover:bg-red-600 text-white text-sm font-medium px-4 py-2 rounded disabled:opacity-50">
                      {busy === p.id ? "Publishing…" : "📌 Publish to Pinterest"}
                    </button>
                  )}
                  {p.status === "approved" && p.platform === "facebook" && (
                    <button onClick={() => publish(p)} disabled={busy === p.id} className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded disabled:opacity-50">
                      {busy === p.id ? "Publishing…" : "f Publish to Facebook"}
                    </button>
                  )}
                  {p.status === "approved" && p.platform === "instagram" && (
                    <>
                      <button onClick={() => publish(p, false)} disabled={busy === p.id || busy === p.id + "_story"} className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white text-sm font-medium px-4 py-2 rounded disabled:opacity-50">
                        {busy === p.id ? "Publishing…" : "◉ Publish to Feed"}
                      </button>
                      <button onClick={() => publish(p, true)} disabled={busy === p.id || busy === p.id + "_story"} className="bg-gradient-to-r from-purple-500 to-orange-500 hover:from-purple-600 hover:to-orange-600 text-white text-sm font-medium px-4 py-2 rounded disabled:opacity-50">
                        {busy === p.id + "_story" ? "Publishing…" : "○ Publish to Story"}
                      </button>
                    </>
                  )}
                  {p.status === "published" && p.engagement_data?.latest && (
                    <div className="w-full bg-white/[0.02] border border-white/[0.06] rounded p-3 mb-2 flex items-center gap-4 text-xs font-mono">
                      <span className="text-white/40 uppercase tracking-wider">Engagement</span>
                      {typeof p.engagement_data.latest.likes === "number" && (
                        <span className="text-white/75">❤ {p.engagement_data.latest.likes.toLocaleString()}</span>
                      )}
                      {typeof p.engagement_data.latest.comments === "number" && (
                        <span className="text-white/75">💬 {p.engagement_data.latest.comments.toLocaleString()}</span>
                      )}
                      {typeof p.engagement_data.latest.shares === "number" && p.engagement_data.latest.shares > 0 && (
                        <span className="text-white/75">↗ {p.engagement_data.latest.shares.toLocaleString()}</span>
                      )}
                      {typeof p.engagement_data.latest.saved === "number" && p.engagement_data.latest.saved > 0 && (
                        <span className="text-white/75">🔖 {p.engagement_data.latest.saved.toLocaleString()}</span>
                      )}
                      {typeof p.engagement_data.latest.reach === "number" && p.engagement_data.latest.reach > 0 && (
                        <span className="text-white/55">👁 {p.engagement_data.latest.reach.toLocaleString()}</span>
                      )}
                      <span className="ml-auto text-white/30 text-[10px]">
                        as of {new Date(p.engagement_data.latest.fetched_at).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {p.status === "published" && p.platform_post_url && (
                    <a href={p.platform_post_url} target="_blank" rel="noopener noreferrer" className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-sm font-medium px-4 py-2 rounded">
                      ↗ View on {plat?.label ?? p.platform}
                    </a>
                  )}
                  <button
                    onClick={() => { navigator.clipboard.writeText(`${p.title}\n\n${p.caption}\n\n${(p.hashtags ?? []).map((h: string) => h.startsWith("#") ? h : "#" + h).join(" ")}\n\n${p.link_url}`); }}
                    className="ml-auto bg-white/[0.04] hover:bg-white/[0.08] text-white/65 border border-white/[0.08] text-sm font-medium px-4 py-2 rounded"
                  >
                    📋 Copy
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AgentTab() {
  const [busy, setBusy] = useState<"plan" | "execute" | null>(null);
  const [daysAhead, setDaysAhead] = useState(7);
  const [preview, setPreview] = useState<any[] | null>(null);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAgent(dryRun: boolean) {
    setBusy(dryRun ? "plan" : "execute");
    setError(null);
    setResult(null);
    if (dryRun) setPreview(null);
    try {
      const r = await fetch("/api/admin/agent/plan-week", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ daysAhead, dryRun }),
      });
      const data = await r.json();
      if (data.success) {
        if (dryRun) setPreview(data.plan);
        else setResult(data);
      } else {
        setError(data.error ?? "Failed");
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="glass-card p-6 space-y-4">
        <div>
          <h2 className="text-white font-display text-2xl mb-2">Autonomous Content Agent</h2>
          <p className="text-white/55 text-sm">
            Scans your destinations, scores them by featured/hidden-gem/season/recency, picks top entries, generates branded posts, and schedules across the week. Alternates IG and FB by day, prime hours (Nepal time).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-white/65 text-sm">Plan ahead:</label>
          <select
            value={daysAhead}
            onChange={(e) => setDaysAhead(parseInt(e.target.value))}
            className="bg-white/[0.03] border border-white/[0.08] rounded px-3 py-1.5 text-white text-sm focus:border-brand-500 outline-none"
          >
            <option value={3}>3 days</option>
            <option value={5}>5 days</option>
            <option value={7}>7 days (1 week)</option>
            <option value={14}>14 days (2 weeks)</option>
          </select>
        </div>

        <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
          <button
            onClick={() => runAgent(true)}
            disabled={!!busy}
            className="bg-white/[0.04] hover:bg-white/[0.08] text-white/75 border border-white/[0.12] text-sm font-medium px-5 py-2.5 rounded-md disabled:opacity-50"
          >
            {busy === "plan" ? "Planning…" : "🔍 Preview plan"}
          </button>
          <button
            onClick={() => runAgent(false)}
            disabled={!!busy}
            className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-6 py-2.5 rounded-md disabled:opacity-50"
          >
            {busy === "execute" ? `Generating ${daysAhead} posts…` : `🚀 Plan & Schedule ${daysAhead} days`}
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded">
            ✗ {error}
          </div>
        )}
      </div>

      {/* Preview results */}
      {preview && (
        <div className="space-y-2">
          <h3 className="text-white/70 text-sm font-mono uppercase tracking-wider">Proposed plan ({preview.length} posts)</h3>
          <div className="space-y-2">
            {preview.map((p: any, i: number) => (
              <div key={i} className="bg-base-900 border border-white/[0.08] rounded-lg p-4 flex items-center gap-4">
                <div className="text-white/35 text-xs font-mono w-8">{(i + 1).toString().padStart(2, "0")}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={p.platform === "instagram" ? "text-pink-400" : "text-blue-400"}>{p.platform === "instagram" ? "◉" : "f"}</span>
                    <span className="text-white font-medium text-sm">{p.name}</span>
                    <span className="text-white/35 text-xs">· {p.province}</span>
                    <span className="bg-purple-500/15 text-purple-400 text-[10px] px-2 py-0.5 rounded font-mono ml-auto">score {p.score}</span>
                  </div>
                  <p className="text-white/45 text-[11px] mt-1">{p.reasons.join(" · ")}</p>
                  <p className="text-emerald-400 text-xs font-mono mt-1.5">📅 {new Date(p.scheduledFor).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Execution results */}
      {result && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-5 space-y-3">
          <h3 className="text-emerald-400 font-medium">✓ Planned {result.planned}/{result.total} posts</h3>
          <div className="space-y-1">
            {result.results.map((r: any, i: number) => (
              <div key={i} className={`text-xs font-mono flex items-center gap-2 ${r.status === "scheduled" ? "text-white/65" : "text-red-400"}`}>
                <span>{r.status === "scheduled" ? "✓" : "✗"}</span>
                <span>{r.name}</span>
                <span className="text-white/35">·</span>
                <span>{r.platform}</span>
                {r.template && <span className="text-purple-400">· {r.template}</span>}
                {r.scheduledFor && <span className="text-white/35 ml-auto">{new Date(r.scheduledFor).toLocaleString()}</span>}
                {r.error && <span className="text-red-400">{r.error}</span>}
              </div>
            ))}
          </div>
          <p className="text-white/45 text-xs pt-2 border-t border-white/[0.06]">
            Posts are auto-approved and scheduled. Cron will publish them at their scheduled times. View in Review Queue → Scheduled filter.
          </p>
        </div>
      )}
    </div>
  );
}

