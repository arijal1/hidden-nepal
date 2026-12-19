// components/home/StatsBanner.tsx
import { AnimatedSection } from "@/components/shared/AnimatedSection";

export function StatsBanner({ destinationCount, trekCount }: { destinationCount?: number; trekCount?: number } = {}) {
  // Nepal facts (constants) + dynamic site counters
  const STATS = [
    { value: "8", label: "of world's 10 highest peaks" },
    { value: destinationCount ? `${destinationCount}+` : "120+", label: "destinations curated" },
    { value: "126", label: "ethnic groups" },
    { value: trekCount ? `${trekCount}+` : "35+", label: "trekking routes" },
  ];

  return (
    <section className="py-14 bg-[#14161A]/[0.05] border-y border-[#14161A]/15">
      <div className="container max-w-[1200px] mx-auto px-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {STATS.map((s, i) => (
            <AnimatedSection key={i} delay={i * 0.08}>
              <p className="text-display-lg text-[#14161A] leading-none mb-2">{s.value}</p>
              <p className="text-[#14161A]/70 text-sm">{s.label}</p>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
}