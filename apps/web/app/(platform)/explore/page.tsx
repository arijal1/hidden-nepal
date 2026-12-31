import type { Metadata } from "next";
import Link from "next/link";
import { Mountain, Wheat, Landmark, Mountain as Peaks, Flower2, Droplets, Trees, MapPin, List } from "lucide-react";
import { getDestinations, getHiddenGems } from "@/lib/supabase/queries/destinations";
import { getAdventures } from "@/lib/supabase/queries/adventures";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { LazyDiscoveryMap } from "@/components/map/LazyDiscoveryMap";
import type { MapMarkerData } from "@/types";

export const metadata: Metadata = {
  alternates: { canonical: "/explore" },
  title: "Explore Nepal — Interactive Map",
  description: "Discover Nepal on an interactive 3D map. Click any marker to explore destinations, hidden gems, and trekking routes.",
};

export const revalidate = 3600;

export default async function ExplorePage() {
  const [{ data: destinations }, gems, adventures] = await Promise.all([
    getDestinations({}, 1, 200),
    getHiddenGems(50),
    getAdventures({ limit: 50 }),
  ]);

  const destMarkers: MapMarkerData[] = destinations
    .filter((d: any) => d.coordinates && d.coordinates.lng != null && d.coordinates.lat != null)
    .map((d: any) => ({
    id: d.id,
    coordinates: d.coordinates,
    type: d.category as any,
    label: d.name,
    slug: d.slug,
    coverImageUrl: d.coverImageUrl,
  }));

  // Hidden gems are destinations too; skip the ones already on the map above.
  const onMap = new Set(destinations.map((d: any) => d.id));
  const gemMarkers: MapMarkerData[] = gems
    .filter((g: any) => g.coordinates && !onMap.has(g.id))
    .map((g: any) => ({
      id: g.id,
      coordinates: g.coordinates,
      type: "hidden_gem" as const,
      label: g.title,
      slug: g.destinations?.slug ?? "hidden-gems",
      coverImageUrl: g.cover_image_url,
    }));

  const advMarkers: MapMarkerData[] = adventures
    .filter((a: any) => a.coordinates)
    .map((a: any) => ({
      id: a.id,
      coordinates: a.coordinates,
      type: "adventure" as const,
      label: a.name,
      slug: a.slug,
      coverImageUrl: a.coverImageUrl ?? a.cover_image_url,
    }));

  const allMarkers = [...destMarkers, ...gemMarkers, ...advMarkers];

  return (
    <div className="min-h-screen bg-base-950">
      <section className="pt-10 pb-6 px-5 border-b-[3px] border-white/80">
        <div className="container max-w-[1200px] mx-auto">
          <AnimatedSection className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <p className="section-label mb-2">Explore</p>
              <h1 className="text-display-md font-bold text-white">Discover Nepal on the map</h1>
              <p className="text-white/80 text-sm mt-2 max-w-md">
                Click any marker to explore. Clusters expand when you zoom in. Filter by category or province.
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/destinations" className="btn-ghost text-sm px-4 py-2.5 rounded-sm inline-flex items-center gap-2"><List size={16} strokeWidth={1.9} />List view</Link>
              <Link href="/nearby" className="btn-ghost text-sm px-4 py-2.5 rounded-sm inline-flex items-center gap-2"><MapPin size={16} strokeWidth={1.9} />Near me</Link>
            </div>
          </AnimatedSection>
        </div>
      </section>

      <div className="px-5 py-6">
        <div className="container max-w-[1200px] mx-auto">
          <LazyDiscoveryMap markers={allMarkers} height={620} showFilters />
        </div>
      </div>

      <section className="px-5 pb-16">
        <div className="container max-w-[1200px] mx-auto">
          <AnimatedSection className="mb-5">
            <p className="section-label">Explore by Province</p>
          </AnimatedSection>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { name:"Koshi", Icon:Mountain, highlight:"Everest" },
              { name:"Madhesh", Icon:Wheat, highlight:"Janakpur" },
              { name:"Bagmati", Icon:Landmark, highlight:"Kathmandu" },
              { name:"Gandaki", Icon:Peaks, highlight:"Annapurna" },
              { name:"Lumbini", Icon:Flower2, highlight:"Buddha's birthplace" },
              { name:"Karnali", Icon:Droplets, highlight:"Rara Lake" },
              { name:"Sudurpashchim", Icon:Trees, highlight:"Khaptad" },
            ].map((prov) => (
              <Link key={prov.name} href={`/destinations?province=${prov.name}`} rel="nofollow"
                className="glass-card p-4 text-center hover:-translate-y-1 hover:border-white/15 transition-all duration-300 group">
                <prov.Icon size={26} strokeWidth={1.6} className="mx-auto mb-2 text-brand-400" />
                <p className="text-white text-sm font-semibold group-hover:text-white transition-colors">{prov.name}</p>
                <p className="text-white/70 text-xs mt-0.5">{prov.highlight}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
