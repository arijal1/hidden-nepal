import Link from "next/link";
import type { RelatedItem } from "@/lib/related/find-related";

const TYPE_PATHS: Record<string, string> = {
  destination: "destinations",
  trek: "treks",
  adventure: "adventures",
  festival: "festivals",
};

const TYPE_LABELS: Record<string, string> = {
  destination: "Destination",
  trek: "Trek",
  adventure: "Adventure",
  festival: "Festival",
};

const TYPE_BADGE_COLORS: Record<string, string> = {
  destination: "border-brand-500/30 bg-brand-500/10 text-brand-400",
  trek: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  adventure: "border-purple-500/30 bg-purple-500/10 text-purple-400",
  festival: "border-rose-500/30 bg-rose-500/10 text-rose-400",
};

export function RelatedContent({
  items,
  title = "You might also like",
  subtitle,
}: {
  items: RelatedItem[];
  title?: string;
  subtitle?: string;
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className="mt-16 pt-12 border-t border-white/[0.06]">
      <div className="mb-7">
        <p className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-2">More to explore</p>
        <h2 className="text-white font-display text-2xl sm:text-3xl">{title}</h2>
        {subtitle && <p className="text-white/45 text-sm mt-2">{subtitle}</p>}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => (
          <Link
            key={`${item.type}-${item.id}`}
            href={`/${TYPE_PATHS[item.type]}/${item.slug}`}
            className="group relative overflow-hidden rounded-xl border border-white/[0.08] hover:border-brand-500/40 transition-all bg-base-900"
          >
            <div className="relative aspect-[4/5] overflow-hidden">
              {item.coverImageUrl ? (
                <img
                  src={item.coverImageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-brand-900/30 to-base-800" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-base-950 via-base-950/30 to-transparent" />

              {/* Type badge */}
              <div className="absolute top-3 left-3">
                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded-full border ${TYPE_BADGE_COLORS[item.type]}`}>
                  {TYPE_LABELS[item.type]}
                </span>
              </div>

              {/* Optional secondary badge (category/difficulty) */}
              {item.badge && (
                <div className="absolute top-3 right-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded-full border border-white/15 bg-base-900/70 text-white/70 backdrop-blur-sm capitalize">
                    {item.badge}
                  </span>
                </div>
              )}
            </div>
            <div className="absolute inset-x-0 bottom-0 p-4">
              <h3 className="text-white font-display text-base leading-tight">{item.name}</h3>
              {item.tagline && <p className="text-white/55 text-xs mt-1.5 line-clamp-2">{item.tagline}</p>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
