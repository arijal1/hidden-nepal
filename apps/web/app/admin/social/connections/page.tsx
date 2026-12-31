import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { tiktokConfigured, tiktokConnection, tiktokKeyHint } from "@/lib/social/tiktok";

export const metadata = { title: "Social connections — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ tiktok?: string; seo?: string }> }) {
  const { sessionClaims } = await auth();
  if ((sessionClaims?.metadata as { role?: string })?.role !== "admin") redirect("/");
  const { tiktok, seo } = await searchParams;
  const tt = tiktokConfigured() ? await tiktokConnection() : null;
  const meta = [
    ["Facebook Page", !!(process.env.FACEBOOK_PAGE_ACCESS_TOKEN && process.env.FACEBOOK_PAGE_ID)],
    ["Instagram", !!(process.env.FACEBOOK_PAGE_ACCESS_TOKEN && process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID)],
  ] as const;
  return (
    <div className="max-w-2xl space-y-6 p-6 text-white">
      <h1 className="text-2xl font-bold">Social connections</h1>
      {tiktok && <p className="text-sm text-emerald-400">{tiktok === "connected" ? "✓ TikTok connected" : `TikTok: ${tiktok}`}</p>}
      <section className="space-y-2">
        {meta.map(([name, ok]) => (
          <p key={name} className="rounded-lg border border-white/10 p-3 text-sm">{name}: <span className={ok ? "text-emerald-400" : "text-red-400"}>{ok ? "configured (token in Vercel)" : "missing in Vercel"}</span></p>
        ))}
        <div className="flex items-center justify-between rounded-lg border border-white/10 p-3 text-sm">
          <p>
            TikTok:{" "}
            {!tiktokConfigured() ? <span className="text-red-400">TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET missing in Vercel</span>
              : tt?.connected ? <span className="text-emerald-400">connected{tt.expiresAt ? ` (session valid until ${new Date(tt.expiresAt).toLocaleDateString("en-AU")})` : ""}</span>
              : <span className="text-amber-400">keys set, not connected yet</span>}
          </p>
          {tiktokConfigured() && <a href="/api/admin/tiktok/connect" className="rounded bg-emerald-500 px-3 py-1.5 text-xs font-medium hover:bg-emerald-600">{tt?.connected ? "Reconnect" : "Connect TikTok"}</a>}
        </div>
      </section>
      {seo && <p className="text-sm text-emerald-400">Search engines: {seo}</p>}
      <form method="post" action="/api/admin/seo/resubmit" className="flex items-center justify-between rounded-lg border border-white/10 p-3 text-sm">
        <p>Refresh all published pages &amp; sitemap and notify Bing/Yandex (IndexNow) after bulk content edits.</p>
        <button className="rounded bg-emerald-500 px-3 py-1.5 text-xs font-medium hover:bg-emerald-600">Resubmit pages</button>
      </form>
      {tiktokConfigured() && <p className="text-xs text-white/75">Client key in use: {tiktokKeyHint()} (production keys start "aw", sandbox keys start "sb")</p>}
      <p className="text-xs text-white/70">TikTok requires a one-time login by the account owner; after that, posting and token refresh run on the server.</p>
    </div>
  );
}
