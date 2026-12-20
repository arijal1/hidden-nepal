import Image from "next/image";

type Props = {
  title: string;
  subtitle?: string | null;
  heroImageUrl?: string | null;
  readMinutes?: number;
  category?: string | null;
  itemCount?: number;
};

const categoryLabels: Record<string, string> = {
  hidden_gems: "Hidden Gems",
  treks: "Trekking",
  festivals: "Festivals",
  planning: "Trip Planning",
  comparison: "Comparison",
  adventure: "Adventure",
  culture: "Culture",
};

export function GuideHero({ title, subtitle, heroImageUrl, readMinutes, category, itemCount }: Props) {
  return (
    <section className="relative w-full">
      <div className="keep-dark relative h-[55vh] min-h-[420px] max-h-[640px] w-full overflow-hidden">
        {heroImageUrl ? (
          <Image src={heroImageUrl} alt={title} fill priority className="object-cover" sizes="100vw" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-stone-700 via-stone-800 to-stone-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
        <div className="absolute inset-0 flex items-end">
          <div className="container mx-auto px-4 pb-12 md:pb-16">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-widest text-amber-300/90 font-medium">
                {category && <span>{categoryLabels[category] || category}</span>}
                {category && (readMinutes || itemCount) && <span>·</span>}
                {readMinutes && <span>{readMinutes} min read</span>}
                {readMinutes && itemCount && <span>·</span>}
                {itemCount && <span>{itemCount} items</span>}
              </div>
              <h1 className="font-bricolage text-4xl md:text-6xl font-bold text-white leading-tight tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-lg md:text-xl text-stone-200 max-w-2xl leading-relaxed">{subtitle}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
