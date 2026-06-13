import type { Metadata } from "next";
import { getAllPublishedGuides } from "@/lib/supabase/queries/guides";
import { GuideCard } from "@/components/guides/GuideCard";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Nepal Travel Guides — Hideout Nepal",
  description: "In-depth travel guides for Nepal: hidden gems, trekking routes, festivals, and trip planning. Written for travelers who want more than the tourist trail.",
  alternates: { canonical: "https://hideoutnepal.com/guides" },
  openGraph: {
    title: "Nepal Travel Guides — Hideout Nepal",
    description: "Curated long-form guides to help you discover the real Nepal.",
    url: "https://hideoutnepal.com/guides",
    type: "website",
  },
};

export default async function GuidesPage() {
  const guides = await getAllPublishedGuides();

  return (
    <main className="min-h-screen bg-stone-50">
      <section className="container mx-auto px-4 pt-16 md:pt-24 pb-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs uppercase tracking-widest text-amber-700 font-medium">Hideout Nepal Guides</p>
          <h1 className="font-bricolage text-4xl md:text-6xl font-bold text-stone-900 leading-tight">
            Long-form guides to the real Nepal
          </h1>
          <p className="text-lg text-stone-600 leading-relaxed">
            Honest, well-researched guides to help you plan deeper. No filler, no clickbait — just curated insight from people who know the country.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-24">
        {guides.length === 0 ? (
          <p className="text-stone-500 italic">Guides coming soon.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {guides.map(g => {
              const items = Array.isArray(g.items) ? g.items : [];
              return (
                <GuideCard
                  key={g.id}
                  slug={g.slug}
                  title={g.title}
                  subtitle={g.subtitle}
                  heroImageUrl={g.hero_image_url}
                  category={g.category}
                  readMinutes={g.read_minutes}
                  itemCount={items.length}
                />
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
