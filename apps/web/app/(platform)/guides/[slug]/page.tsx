import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getGuideBySlug, getAllGuideSlugs, getAllPublishedGuides, type GuideItem as GuideItemType } from "@/lib/supabase/queries/guides";
import { GuideHero } from "@/components/guides/GuideHero";
import { GuideItem } from "@/components/guides/GuideItem";
import { GuideMarkdown } from "@/components/guides/GuideMarkdown";
import { GuideCard } from "@/components/guides/GuideCard";
import { safeJsonLd } from "@/lib/security/json-ld";
import { stripBrand } from "@/lib/seo/title";

export const revalidate = 3600;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

export async function generateStaticParams() {
  const slugs = await getAllGuideSlugs();
  return slugs.map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide) return { title: "Guide not found", robots: { index: false, follow: false } };
  const url = "https://hideoutnepal.com/guides/" + guide.slug;
  const title = stripBrand(guide.seo_title || guide.title);
  const description = guide.seo_description || guide.subtitle || "Read our in-depth guide: " + guide.title;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: guide.og_image_url || guide.hero_image_url ? [{ url: (guide.og_image_url || guide.hero_image_url) as string }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

type ContentRow = {
  slug: string;
  name: string;
  description?: string | null;
  cover_image_url?: string | null;
  province?: string | null;
  category?: string | null;
  duration_days?: number | null;
  difficulty?: string | null;
  start_date?: string | null;
  season?: string | null;
  festival_type?: string | null;
};

async function fetchItemContent(items: GuideItemType[]): Promise<Record<string, ContentRow>> {
  const grouped: Record<string, string[]> = {};
  for (const item of items) {
    (grouped[item.content_type] = grouped[item.content_type] || []).push(item.slug);
  }
  const result: Record<string, ContentRow> = {};
  const tableMap: Record<string, string> = {
    destination: "destinations",
    trek: "treks",
    festival: "festivals",
    adventure: "adventures",
  };
  for (const [contentType, slugs] of Object.entries(grouped)) {
    const table = tableMap[contentType];
    if (!table) continue;
    const { data } = await supabase.from(table).select("*").in("slug", slugs);
    if (data) {
      for (const row of data) {
        result[contentType + ":" + row.slug] = row as ContentRow;
      }
    }
  }
  return result;
}

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide) notFound();

  const items: GuideItemType[] = Array.isArray(guide.items) ? guide.items : [];
  const contentMap = await fetchItemContent(items);

  const allGuides = await getAllPublishedGuides();
  const related = allGuides.filter(g => g.slug !== guide.slug).slice(0, 3);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://hideoutnepal.com" },
      { "@type": "ListItem", position: 2, name: "Guides", item: "https://hideoutnepal.com/guides" },
      { "@type": "ListItem", position: 3, name: guide.title, item: "https://hideoutnepal.com/guides/" + guide.slug },
    ],
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.subtitle || guide.seo_description,
    image: guide.hero_image_url ? [guide.hero_image_url] : undefined,
    datePublished: guide.published_at,
    dateModified: guide.updated_at,
    publisher: { "@type": "Organization", name: "Hideout Nepal", url: "https://hideoutnepal.com" },
    author: { "@type": "Organization", name: "Hideout Nepal" },
    mainEntityOfPage: "https://hideoutnepal.com/guides/" + guide.slug,
  };

  let currentGroup: string | undefined = undefined;
  let itemNumber = 0;

  return (
    <main className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(articleSchema) }} />

      <GuideHero
        title={guide.title}
        subtitle={guide.subtitle}
        heroImageUrl={guide.hero_image_url}
        readMinutes={guide.read_minutes}
        category={guide.category}
        itemCount={items.length}
      />

      <article className="container mx-auto px-4 py-12 md:py-16 max-w-4xl">
        <div className="mb-12">
          <GuideMarkdown content={guide.intro_markdown} />
        </div>

        <div className="space-y-12">
          {items.map((item, idx) => {
            const content = contentMap[item.content_type + ":" + item.slug];
            if (!content) return null;
            itemNumber += 1;
            const showGroupLabel = item.group_label && item.group_label !== currentGroup;
            if (showGroupLabel) currentGroup = item.group_label;

            const meta: { label: string; value: string }[] = [];
            if (content.province) meta.push({ label: "Province", value: content.province });
            if (content.duration_days) meta.push({ label: "Duration", value: content.duration_days + " days" });
            if (content.difficulty) meta.push({ label: "Difficulty", value: content.difficulty });
            if (content.start_date) meta.push({ label: "Date", value: new Date(content.start_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) });
            if (content.season) meta.push({ label: "Season", value: content.season });
            if (content.festival_type) meta.push({ label: "Tradition", value: content.festival_type });

            return (
              <div key={item.content_type + "-" + item.slug + "-" + idx}>
                {showGroupLabel && (
                  <div className="border-b border-amber-300 pb-3 mb-8 mt-6">
                    <p className="text-xs uppercase tracking-widest text-amber-700 font-bold">{item.group_label}</p>
                  </div>
                )}
                <GuideItem
                  index={itemNumber}
                  contentType={item.content_type}
                  slug={item.slug}
                  name={content.name}
                  description={content.description}
                  imageUrl={content.cover_image_url}
                  meta={meta}
                  commentary={item.commentary_markdown}
                />
              </div>
            );
          })}
        </div>

        {guide.conclusion_markdown && (
          <div className="border-t border-stone-200 pt-12 mt-16">
            <GuideMarkdown content={guide.conclusion_markdown} />
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="bg-stone-50 py-16">
          <div className="container mx-auto px-4 max-w-6xl">
            <h2 className="font-bricolage text-3xl font-bold text-stone-900 mb-8">More Nepal guides</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map(r => (
                <GuideCard
                  key={r.id}
                  slug={r.slug}
                  title={r.title}
                  subtitle={r.subtitle}
                  heroImageUrl={r.hero_image_url}
                  category={r.category}
                  readMinutes={r.read_minutes}
                  itemCount={Array.isArray(r.items) ? r.items.length : 0}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
