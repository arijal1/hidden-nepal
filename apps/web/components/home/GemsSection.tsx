// components/home/GemsSection.tsx
import Link from "next/link";
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/shared/AnimatedSection";

export function GemsSection({ gems }: { gems: any[] }) {
  const displayGems = gems.length > 0 ? gems : FALLBACK_GEMS;
  return (
    <section className="py-20 px-5 bg-gradient-to-b from-white to-white">
      <div className="container max-w-[1200px] mx-auto">
        <AnimatedSection className="text-center mb-14 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-3 mb-5">
            <div className="h-px w-10 bg-[#F2B33D]/15" />
            <span className="text-[#9a6a00] text-xs font-mono tracking-[0.3em] uppercase">Chapter 02 · Hidden Gems</span>
            <div className="h-px w-10 bg-[#F2B33D]/15" />
          </div>
          <h2 className="font-display text-[#14161A] leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2rem, 4.5vw, 3.5rem)" }}>
            The Nepal locals<br /><span className="italic text-[#9a6a00] font-normal">keep to themselves.</span>
          </h2>
          <p className="text-[#14161A]/80 text-base font-light mt-5 max-w-md mx-auto leading-relaxed">
            Places discovered by travelers, verified by locals. No tours. No crowds.
          </p>
        </AnimatedSection>

        <StaggerContainer className="m-carousel sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {displayGems.slice(0, 6).map((gem, i) => (
            <StaggerItem key={gem.id ?? i}>
              <Link href={gem.slug ? `/destinations/${gem.slug}` : "/hidden-gems"} className="block paper-card p-5 border-[#9a6a00]/40 hover:border-[#9a6a00]/40 hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
                <div className="flex justify-between items-start mb-3">
                  <span className="gem-badge">Hidden Gem</span>
                  <span className="text-[#14161A]/70 group-hover:text-[#14161A]/70 transition-colors">→</span>
                </div>
                <h3 className="text-[#14161A] font-display font-semibold text-lg mb-1">{gem.title ?? gem.name}</h3>
                <p className="text-[#14161A]/80 text-sm leading-relaxed line-clamp-2">{gem.story ?? gem.desc}</p>
                <p className="text-[#14161A]/70 text-[10px] font-mono uppercase tracking-wider mt-3">📍 {gem.region}</p>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <div className="text-center">
          <Link href="/hidden-gems" className="inline-flex items-center gap-2 border border-[#9a6a00]/40 bg-[#F2B33D]/15 text-[#9a6a00] text-sm font-semibold px-6 py-3 rounded-xl hover:bg-[#F2B33D]/15 transition-colors">
            Submit a Hidden Gem ✦
          </Link>
        </div>
      </div>
    </section>
  );
}

const FALLBACK_GEMS = [
  { id: 1, title: "Panch Pokhari", story: "Five sacred glacial lakes above 4,000m in Sindhupalchok — barely 80km from Kathmandu.", region: "Sindhupalchok" },
  { id: 2, title: "Khopra Ridge", story: "The anti-Poon Hill. Same Annapurna views, zero crowds. Community homestays at 3,660m.", region: "Myagdi" },
  { id: 3, title: "Sailung Hill", story: "360° Himalaya panorama 2 hours from Kathmandu. Almost no foreign tourists know this exists.", region: "Dolakha" },
  { id: 4, title: "Limi Valley", story: "Tibet-border villages so remote they receive fewer than 100 foreign visitors per year.", region: "Humla" },
  { id: 5, title: "Jatapokhari", story: "A ghost lake lost in bamboo forest. Sacred, silent, other-worldly.", region: "Taplejung" },
  { id: 6, title: "Ganesh Himal BC", story: "An untouched base camp with Ganesh Himal views — no permit required, no crowds.", region: "Gorkha" },
];
