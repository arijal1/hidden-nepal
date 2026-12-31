import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { CommunitySeriesStudio, type CommunityLogItem, type EntityOption, type WeeklyPick } from "./CommunitySeriesStudio";

export const metadata = { title: "Community Series — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CommunitySeriesPage() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/");

  const db = createAdminClient();
  const [destRes, trekRes, festRes, advRes, logRes] = await Promise.all([
    db.from("destinations").select("slug,name,province,is_hidden_gem,is_featured").eq("is_published", true).order("name"),
    db.from("treks").select("slug,name,difficulty,duration_days").eq("is_published", true).order("name"),
    db.from("festivals").select("slug,name,season,start_date,primary_region").eq("is_published", true).order("name"),
    db.from("adventures").select("slug,name,type,province").eq("is_published", true).order("name"),
    db
      .from("social_posts")
      .select("id,entity_type,entity_slug,entity_name,platform,title,template,published_at,platform_post_url,engagement_data")
      .eq("generated_by", "community-series")
      .order("published_at", { ascending: false })
      .limit(40),
  ]);

  const destinations: EntityOption[] = (destRes.data ?? []).map((d: any) => ({
    slug: d.slug,
    name: d.name,
    meta: [d.province, d.is_hidden_gem ? "Hidden gem" : ""].filter(Boolean).join(" · "),
  }));
  const treks: EntityOption[] = (trekRes.data ?? []).map((t: any) => ({
    slug: t.slug,
    name: t.name,
    meta: [t.duration_days ? `${t.duration_days}d` : "", t.difficulty].filter(Boolean).join(" · "),
  }));
  const festivals: EntityOption[] = (festRes.data ?? []).map((f: any) => ({
    slug: f.slug,
    name: f.name,
    meta: [f.primary_region, f.season].filter(Boolean).join(" · "),
  }));
  const adventures: EntityOption[] = (advRes.data ?? []).map((a: any) => ({
    slug: a.slug,
    name: a.name,
    meta: [a.type, a.province].filter(Boolean).join(" · "),
  }));

  const history: CommunityLogItem[] = (logRes.data ?? []).map((row: any) => ({
    id: row.id,
    entityType: row.entity_type,
    entitySlug: row.entity_slug,
    entityName: row.entity_name,
    platform: row.platform,
    title: row.title,
    series: row.template ?? "beyond_ktm",
    publishedAt: row.published_at,
    postUrl: row.platform_post_url ?? null,
    communityName: row.engagement_data?.community_name ?? row.platform,
  }));

  // Avoid suggesting places already posted in the last 60 days.
  const cutoff = Date.now() - 60 * 864e5;
  const recentlyPosted = new Set(
    history
      .filter((h) => h.publishedAt && new Date(h.publishedAt).getTime() >= cutoff)
      .map((h) => `${h.entityType}:${h.entitySlug}`)
  );

  // Build up to 3 timely weekly picks from our live database.
  const picks: WeeklyPick[] = [];
  const now = Date.now();
  const in45Days = now + 45 * 864e5;

  const upcomingFest = (festRes.data ?? [])
    .filter((f: any) => {
      if (!f.start_date || recentlyPosted.has(`festival:${f.slug}`)) return false;
      const t = new Date(f.start_date).getTime();
      return t >= now - 864e5 && t <= in45Days;
    })
    .sort((a: any, b: any) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())[0];

  if (upcomingFest) {
    picks.push({
      label: "Upcoming festival",
      reason: `Starts ${upcomingFest.start_date}`,
      entityType: "festival",
      slug: upcomingFest.slug,
      name: upcomingFest.name,
      series: "festival_window",
      channel: "reddit",
      communityName: "r/Nepal",
    });
  }

  const gemDest =
    (destRes.data ?? []).find((d: any) => d.is_hidden_gem && !recentlyPosted.has(`destination:${d.slug}`)) ??
    (destRes.data ?? []).find((d: any) => !recentlyPosted.has(`destination:${d.slug}`));
  if (gemDest) {
    picks.push({
      label: "Lesser-known spot",
      reason: gemDest.province ? `${gemDest.province} · not posted recently` : "Not posted recently",
      entityType: "destination",
      slug: gemDest.slug,
      name: gemDest.name,
      series: "beyond_ktm",
      channel: "reddit",
      communityName: "r/solotravel",
    });
  }

  const freshTrek = (trekRes.data ?? []).find((t: any) => !recentlyPosted.has(`trek:${t.slug}`));
  if (freshTrek) {
    picks.push({
      label: "Trek reality check",
      reason: [freshTrek.duration_days ? `${freshTrek.duration_days} days` : "", freshTrek.difficulty].filter(Boolean).join(" · ") || "Not posted recently",
      entityType: "trek",
      slug: freshTrek.slug,
      name: freshTrek.name,
      series: "trek_reality",
      channel: "reddit",
      communityName: "r/Trekking",
    });
  }

  return (
    <CommunitySeriesStudio
      entities={{ destination: destinations, trek: treks, festival: festivals, adventure: adventures }}
      initialHistory={history}
      weeklyPicks={picks}
    />
  );
}
