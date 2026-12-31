// app/sitemap.ts — Full dynamic sitemap with real lastmod from DB
import type { MetadataRoute } from "next";
import { getAllDestinationsForSitemap } from "@/lib/supabase/queries/destinations";
import { getAllTreksForSitemap } from "@/lib/supabase/queries/treks";
import { getAllAdventuresForSitemap } from "@/lib/supabase/queries/adventures";
import { getAllFestivals } from "@/lib/supabase/queries/festivals";
import { getAllPublishedGuides } from "@/lib/supabase/queries/guides";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";

export const revalidate = 3600; // 1 hour so newly published pages show up promptly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [destinations, treks, adventures, festivals, guides] = await Promise.all([
    getAllDestinationsForSitemap(),
    getAllTreksForSitemap(),
    getAllAdventuresForSitemap(),
    getAllFestivals(),
    getAllPublishedGuides(),
  ]);

  // Static high-value pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/explore/provinces`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/destinations`, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/treks`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/adventures`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/festivals`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/hidden-gems`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/guides`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/spiritual`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/safety`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/community`, changeFrequency: "weekly", priority: 0.6 },
    // Plan section
    { url: `${SITE_URL}/plan`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/visa`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/plan/budget`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/plan/packing`, changeFrequency: "monthly", priority: 0.7 },
    // Festival seasons + KV jatra hub
    { url: `${SITE_URL}/festivals/spring`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/monsoon`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/autumn`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/winter`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/festivals/kathmandu-valley-jatra`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/festivals/now`, changeFrequency: "daily", priority: 0.9 },
    // Legal (lower priority)
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // Exclude legacy destination slugs that 301-redirect in next.config.ts so sitemap.xml only lists canonical URLs.
  const REDIRECTED_DESTINATION_SLUGS = new Set([
    "dubar-square-patan",
    "pumdikot",
    "bardia-national-park",
    "janakpur",
    "bhaktapur",
  ]);

  // Detail pages with real lastmod from DB
  const destinationPages: MetadataRoute.Sitemap = destinations
    .filter((d) => !REDIRECTED_DESTINATION_SLUGS.has(d.slug))
    .map((d) => ({
      url: `${SITE_URL}/destinations/${d.slug}`,
      lastModified: d.updated_at ? new Date(d.updated_at) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }));

  const trekPages: MetadataRoute.Sitemap = treks.map((t) => ({
    url: `${SITE_URL}/treks/${t.slug}`,
    lastModified: t.updated_at ? new Date(t.updated_at) : undefined,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const adventurePages: MetadataRoute.Sitemap = adventures.map((a) => ({
    url: `${SITE_URL}/adventures/${a.slug}`,
    lastModified: a.updated_at ? new Date(a.updated_at) : undefined,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const festivalPages: MetadataRoute.Sitemap = festivals.map((f) => ({
    url: `${SITE_URL}/festivals/${f.slug}`,
    lastModified: f.updatedAt ? new Date(f.updatedAt) : undefined,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const guidePages: MetadataRoute.Sitemap = guides.map((g) => ({
    url: `${SITE_URL}/guides/${g.slug}`,
    lastModified: g.updated_at ? new Date(g.updated_at) : undefined,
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
