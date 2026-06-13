import Image from "next/image";
import Link from "next/link";
import { GuideMarkdown } from "./GuideMarkdown";

type Props = {
  index: number;
  contentType: "destination" | "trek" | "festival" | "adventure";
  slug: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  meta?: { label: string; value: string }[];
  commentary: string;
};

const typeLabels = {
  destination: "Destination",
  trek: "Trek",
  festival: "Festival",
  adventure: "Adventure",
};

const typeHrefBase = {
  destination: "/destinations",
  trek: "/treks",
  festival: "/festivals",
  adventure: "/adventures",
};

export function GuideItem({ index, contentType, slug, name, description, imageUrl, meta, commentary }: Props) {
  const href = typeHrefBase[contentType] + "/" + slug;
  return (
    <article className="border-t border-stone-200 pt-10 md:pt-12">
      <div className="flex items-baseline gap-4 mb-6">
        <span className="font-bricolage text-5xl md:text-6xl font-bold text-stone-300 leading-none">
          {String(index).padStart(2, "0")}
        </span>
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-widest text-stone-500 font-medium">{typeLabels[contentType]}</p>
          <h2 className="font-bricolage text-2xl md:text-3xl font-bold text-stone-900 leading-tight">
            <Link href={href} className="hover:text-brand-600 transition-colors">{name}</Link>
          </h2>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 md:gap-10 items-start">
        <Link href={href} className="block relative aspect-[4/3] overflow-hidden rounded-lg bg-stone-100 group">
          {imageUrl ? (
            <Image src={imageUrl} alt={name} fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width: 768px) 100vw, 50vw" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-stone-400 text-sm">No image</div>
          )}
        </Link>

        <div className="space-y-5">
          {meta && meta.length > 0 && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
              {meta.map((m, i) => (
                <div key={i}>
                  <span className="text-stone-500">{m.label}: </span>
                  <span className="font-medium text-stone-800">{m.value}</span>
                </div>
              ))}
            </div>
          )}
          {description && <p className="text-stone-700 leading-relaxed italic">{description}</p>}
          <GuideMarkdown content={commentary} />
          <Link href={href} className="inline-flex items-center gap-2 text-amber-700 hover:text-amber-800 font-medium text-sm">
            Read full {typeLabels[contentType].toLowerCase()} guide →
          </Link>
        </div>
      </div>
    </article>
  );
}
