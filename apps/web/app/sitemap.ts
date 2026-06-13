// app/sitemap.ts — Full dynamic sitemap with real lastmod from DB
import type { MetadataRoute } from "next";
import { getAllDestinationsForSitemap } from "@/lib/supabase/queries/destinations";
import { getAllTreksForSitemap } from "@/lib/supabase/queries/treks";
import { getAllAdventuresForSitemap } from "@/lib/supabase/queries/adventures";
import { getAllFestivals } from "@/lib/supabase/queries/festivals";
import { getAllPublishedGuides } from "@/lib/supabase/queries/guides";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";

export const revalidate = 86400; // 24 hours

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [destinations, treks, adventures, festivals, guides] = await Promise.all([
    getAllDestinationsForSitemap(),
    getAllTreksForSitemap(),
    getAllAdventuresForSitemap(),
    getAllFestivals(),
    getAllPublishedGuides(),
  ]);

  const now = new Date();

  // Static high-value pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/explore`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/destinations`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/treks`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/adventures`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/festivals`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/hidden-gems`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/spiritual`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/safety`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/community`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    // Plan section
    { url: `${SITE_URL}/plan`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/plan/visa`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/plan/budget`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/plan/packing`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    // Festival seasons + KV jatra hub
    { url: `${SITE_URL}/festivals/spring`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/monsoon`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/autumn`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/winter`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/kathmandu-valley-jatra`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/festivals/now`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    // Legal (lower priority)
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  // Detail pages with real lastmod from DB
  const destinationPages: MetadataRoute.Sitemap = destinations.map((d) => ({
    url: `${SITE_URL}/destinations/${d.slug}`,
    lastModified: d.updated_at ? new Date(d.updated_at) : now,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const trekPages: MetadataRoute.Sitemap = treks.map((t) => ({
    url: `${SITE_URL}/treks/${t.slug}`,
    lastModified: t.updated_at ? new Date(t.updated_at) : now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const adventurePages: MetadataRoute.Sitemap = adventures.map((a) => ({
    url: `${SITE_URL}/adventures/${a.slug}`,
    lastModified: a.updated_at ? new Date(a.updated_at) : now,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const festivalPages: MetadataRoute.Sitemap = festivals.map((f) => ({
    url: `${SITE_URL}/festivals/${f.slug}`,
    lastModified: f.updatedAt ? new Date(f.updatedAt) : now,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const guidePages: MetadataRoute.Sitemap = guides.map((g) => ({
    url: `${SITE_URL}/guides/${g.slug}`,
    lastModified: g.updated_at ? new Date(g.updated_at) : now,
    changeFrequency: "monthly" as const,
    priority: 0.85,
  }));

  return [
    ...staticPages,
    ...destinationPages,
    ...trekPages,
    ...adventurePages,
    ...festivalPages,
    ...guidePages,
  ];
}
