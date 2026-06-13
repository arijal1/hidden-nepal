import Image from "next/image";
import Link from "next/link";

type Props = {
  slug: string;
  title: string;
  subtitle?: string | null;
  heroImageUrl?: string | null;
  category?: string | null;
  readMinutes?: number;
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

export function GuideCard({ slug, title, subtitle, heroImageUrl, category, readMinutes, itemCount }: Props) {
  return (
    <Link href={"/guides/" + slug} className="group block">
      <article className="overflow-hidden rounded-xl border border-stone-200 bg-white hover:border-stone-300 hover:shadow-lg transition-all duration-300 h-full">
        <div className="relative aspect-[16/9] bg-stone-100 overflow-hidden">
          {heroImageUrl ? (
            <Image src={heroImageUrl} alt={title} fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-stone-200 to-stone-300" />
          )}
          {category && (
            <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-stone-800 text-[10px] uppercase tracking-widest font-medium px-2 py-1 rounded">
              {categoryLabels[category] || category}
            </span>
          )}
        </div>
        <div className="p-5 space-y-2">
          <h3 className="font-bricolage text-xl font-bold text-stone-900 leading-snug group-hover:text-amber-700 transition-colors">{title}</h3>
          {subtitle && <p className="text-sm text-stone-600 leading-relaxed line-clamp-2">{subtitle}</p>}
          <div className="flex gap-3 text-xs text-stone-500 pt-1">
            {readMinutes && <span>{readMinutes} min read</span>}
            {itemCount ? <span>· {itemCount} items</span> : null}
          </div>
        </div>
      </article>
    </Link>
  );
}
