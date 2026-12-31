import { getRelatedAdventures } from "@/lib/related/find-related";
import { SeasonPanel } from "@/components/ui/SeasonPanel";
import { RelatedContent } from "@/components/shared/RelatedContent";
import { Price } from "@/components/shared/Price";
import { notFound } from "next/navigation";
import Image from "next/image";
import type { Metadata } from "next";
import { getAdventure, getAllAdventuresForSitemap } from "@/lib/supabase/queries/adventures";
import { InquiryForm } from "@/components/adventures/InquiryForm";
import { WhatsAppButton } from "@/components/inquiry/WhatsAppButton";
import { DestinationMap } from "@/components/destinations/DestinationMap";
import { TripEssentials } from "@/components/affiliates/TripEssentials";
import { PinItButton } from "@/components/social/PinItButton";
import { adventureSchema, breadcrumbSchema } from "@/lib/seo/schema";
import { safeJsonLd } from "@/lib/security/json-ld";

export const revalidate = 1800;

export async function generateStaticParams() {
  const adventures = await getAllAdventuresForSitemap();
  return adventures.map((a) => ({ slug: a.slug }));
}

import { buildCoverOgUrl } from "@/lib/seo/og-image";
import { stripBrand } from "@/lib/seo/title";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const adv = await getAdventure(slug);
  if (!adv) return { title: "Adventure not found", robots: { index: false, follow: false } };
  const title = stripBrand(adv.seoTitle ?? `${adv.name} — Nepal Adventure`);
  const description = adv.seoDescription ?? adv.tagline ?? `${adv.name} adventure experience in Nepal.`;
  const ogImage = buildCoverOgUrl({
    kicker: "Adventure",
    title: adv.name,
    meta: adv.province ? `${adv.province}, Nepal` : "Nepal",
    subtitle: adv.tagline,
    imageUrl: adv.coverImageUrl,
  });
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    alternates: { canonical: `https://hideoutnepal.com/adventures/${slug}` },
  };
}

const TYPE_LABELS: Record<string, string> = {
  rafting: "Rafting", paragliding: "Paragliding", bungee: "Bungee",
  mtb: "Mountain Biking", heli: "Helicopter", wildlife: "Wildlife Safari",
  climbing: "Climbing", zipline: "Zipline",
};

export default async function AdventureDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const adv = await getAdventure(slug);
  if (!adv) notFound();
  const related = await getRelatedAdventures(adv.id, { type: adv.type, province: adv.province, limit: 4 });

  return (
    <div className="min-h-screen bg-base-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(adventureSchema(adv)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(
            breadcrumbSchema([
              { name: "Home", url: "https://hideoutnepal.com" },
              { name: "Adventures", url: "https://hideoutnepal.com/adventures" },
              { name: adv.name, url: `https://hideoutnepal.com/adventures/${adv.slug}` },
            ])
          ),
        }}
      />
      {/* Hero */}
      <section className="keep-dark relative h-[60vh] min-h-[450px]">
        {adv.coverImageUrl && (
          <Image src={adv.coverImageUrl} alt={adv.name} fill sizes="100vw" priority className="object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-base-950 via-base-950/40 to-base-950/30" />
        <div className="absolute bottom-0 left-0 right-0 px-5 pb-10">
          <div className="container max-w-[1200px] mx-auto">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="bg-brand-500/95 text-white text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full">
                {TYPE_LABELS[adv.type] ?? adv.type}
              </span>
              {adv.isSignature && (
                <span className="bg-white/15 text-white text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur-md">
                  Signature
                </span>
              )}
              {adv.difficulty && (
                <span className="bg-white/15 text-white text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur-md capitalize">
                  {adv.difficulty}
                </span>
              )}
            </div>
            <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em] mb-3" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
              {adv.name}
            </h1>
            <p className="text-white/65 text-sm">{adv.locationName} · {adv.province}</p>
            <div className="mt-4">
              <PinItButton
                media={`https://hideoutnepal.com/api/og/pin?title=${encodeURIComponent(adv.name)}&subtitle=${encodeURIComponent("Adventure in Nepal")}&image=${encodeURIComponent(adv.cover_image_url ?? "")}`}
                description={`${adv.name} in ${adv.locationName}, Nepal. Save for trip planning.`}
                size="sm"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="container max-w-[1200px] mx-auto px-5 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-10">
            {adv.tagline && (
              <p className="font-display text-white/85 text-2xl leading-tight italic">"{adv.tagline}"</p>
            )}
            {adv.description && (
              <div className="text-white/70 text-base leading-relaxed whitespace-pre-line">{adv.description}</div>
            )}

            {adv.coordinates && (
              <section>
                <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-4">Where it happens</h2>
                <div className="rounded-2xl overflow-hidden border border-white/[0.08] h-[360px]">
                  <DestinationMap coordinates={adv.coordinates} name={adv.name} />
                </div>
              </section>
            )}

            {adv.highlights.length > 0 && (
              <section>
                <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-4">Highlights</h2>
                <ul className="space-y-2">
                  {adv.highlights.map((h, i) => (
                    <li key={i} className="flex gap-3 text-white/75 text-sm">
                      <span className="text-brand-400 mt-0.5">✦</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {adv.whatsIncluded.length > 0 && (
                <section className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5">
                  <h3 className="text-emerald-400 text-xs font-mono uppercase tracking-widest mb-3">Included</h3>
                  <ul className="space-y-1.5">
                    {adv.whatsIncluded.map((x, i) => (
                      <li key={i} className="text-white/70 text-sm flex gap-2">
                        <span className="text-emerald-400">✓</span><span>{x}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {adv.whatsExcluded.length > 0 && (
                <section className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5">
                  <h3 className="text-white/75 text-xs font-mono uppercase tracking-widest mb-3">Not Included</h3>
                  <ul className="space-y-1.5">
                    {adv.whatsExcluded.map((x, i) => (
                      <li key={i} className="text-white/75 text-sm flex gap-2">
                        <span className="text-white/65">·</span><span>{x}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {adv.whatToBring.length > 0 && (
              <section>
                <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-4">What to bring</h2>
                <div className="flex flex-wrap gap-2">
                  {adv.whatToBring.map((x, i) => (
                    <span key={i} className="text-white/65 text-sm bg-white/[0.04] border border-white/[0.08] rounded-full px-3 py-1.5">{x}</span>
                  ))}
                </div>
              </section>
            )}

            {adv.warnings.length > 0 && (
              <section className="bg-gold-400/[0.06] border border-gold-400/20 rounded-2xl p-5">
                <h3 className="text-gold-400 text-xs font-mono uppercase tracking-widest mb-2">Good to know</h3>
                <ul className="space-y-1.5">
                  {adv.warnings.map((w, i) => (
                    <li key={i} className="text-white/70 text-sm flex gap-2"><span className="text-gold-400">⚠</span><span>{w}</span></li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Sidebar — pricing + CTA (sticky) */}
          <aside className="lg:sticky lg:top-24 lg:self-start space-y-5">
            <div className="bg-white/[0.04] border border-white/[0.1] rounded-2xl p-6">
              {adv.priceFrom && (
                <div className="mb-5">
                  <p className="text-white/70 text-[10px] font-mono uppercase tracking-widest mb-1">From</p>
                  <p className="font-display text-white text-4xl leading-none"><Price amount={adv.priceFrom} from={adv.currency ?? "USD"} showCode /></p>
                  {adv.priceTo && adv.priceTo > adv.priceFrom && (
                    <p className="text-white/70 text-sm mt-1">up to <Price amount={adv.priceTo} from={adv.currency ?? "USD"} /></p>
                  )}
                  {adv.priceNote && <p className="text-white/70 text-xs mt-2">{adv.priceNote}</p>}
                </div>
              )}

              <WhatsAppButton contentType="adventure" contentName={adv.name} className="w-full justify-center mb-3">
                Chat on WhatsApp
              </WhatsAppButton>
              <InquiryForm adventureId={adv.id} adventureName={adv.name} buttonClassName="w-full bg-brand-500 hover:bg-brand-600 text-white py-3 rounded-md text-sm font-medium tracking-wide transition-all flex items-center justify-center gap-2" />

              <div className="mt-5 pt-5 border-t border-white/[0.08] space-y-3">
                {adv.durationLabel && (
                  <div className="flex justify-between text-sm">
                    <span className="text-white/70">Duration</span>
                    <span className="text-white">{adv.durationLabel}</span>
                  </div>
                )}
                {adv.difficulty && (
                  <div className="flex justify-between text-sm">
                    <span className="text-white/70">Difficulty</span>
                    <span className="text-white capitalize">{adv.difficulty}</span>
                  </div>
                )}
                {adv.bestSeason.length > 0 && (
                  <div className="text-sm">
                    <div className="text-white/70 mb-2">Best season</div>
                    <SeasonPanel compact seasons={adv.bestSeason} />
                  </div>
                )}
                {adv.minAge !== undefined && adv.minAge !== null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-white/70">Min age</span>
                    <span className="text-white">{adv.minAge}+</span>
                  </div>
                )}
                {adv.groupSizeMin && (
                  <div className="flex justify-between text-sm">
                    <span className="text-white/70">Group size</span>
                    <span className="text-white">{adv.groupSizeMin}{adv.groupSizeMax ? `–${adv.groupSizeMax}` : "+"}</span>
                  </div>
                )}
              </div>
            </div>

            {adv.operatorName && (
              <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-5">
                <p className="text-white/70 text-[10px] font-mono uppercase tracking-widest mb-2">Operated by</p>
                <p className="text-white font-medium">{adv.operatorName}</p>
                {adv.operatorPhone && <p className="text-white/75 text-sm mt-1">{adv.operatorPhone}</p>}
              </div>
            )}
          </aside>
        </div>

        <TripEssentials
          contentType="adventure"
          contentId={adv.id}
          contentSlug={adv.slug}
          contentName={adv.name}
          latitude={(adv as any).latitude}
          longitude={(adv as any).longitude}
        />

        <RelatedContent items={related} title="Similar adventures" />
      </div>
    </div>
  );
}
