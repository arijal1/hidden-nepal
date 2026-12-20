"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/shared/AnimatedSection";
import type { Destination } from "@/types";

export function DestinationsGrid({ destinations, totalCount }: { destinations: Destination[]; totalCount?: number }) {
  return (
    <section className="py-20 px-5">
      <div className="container max-w-[1200px] mx-auto">
        <AnimatedSection className="flex items-end justify-between gap-4 flex-wrap mb-14">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-600 text-xs font-mono tracking-[0.3em] uppercase">Chapter 01</span>
              <div className="h-px w-16 bg-brand-600/10" />
            </div>
            <h2 className="font-display text-[#14161A] leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2rem, 4.5vw, 3.5rem)" }}>
              Destinations<br />
              <span className="italic text-brand-600 font-normal">worth the journey.</span>
            </h2>
            <p className="text-[#14161A]/80 text-base font-light mt-5 max-w-md leading-relaxed">
              Curated places that don't show up on Instagram. Yet.
            </p>
          </div>
          <Link href="/destinations" className="border-2 border-[#14161A] hover:bg-[#14161A] hover:text-white text-[#14161A] font-semibold px-6 py-3 rounded-md text-sm tracking-wide transition-all">
            View all {totalCount ?? destinations.length} →
          </Link>
        </AnimatedSection>

        <StaggerContainer className="m-carousel sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {destinations.slice(0, 6).map((dest, i) => (
            <StaggerItem key={dest.id}>
              <DestCard dest={dest} large={false} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

function DestCard({ dest, large }: { dest: Destination; large: boolean }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Link href={`/destinations/${dest.slug}`}
      className="destination-card group relative block rounded-2xl overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        transform: hovered ? "translateY(-5px)" : "none",
        boxShadow: hovered ? "var(--shadow-card-hover)" : "var(--shadow-card)",
        transition: "all 0.45s cubic-bezier(0.22,1,0.36,1)",
      }}
    >
      <div style={{ height: 360, position: "relative" }}>
        <Image
          src={dest.coverImageUrl}
          alt={dest.name}
          fill
          sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 400px"
          className="object-cover destination-card-img"
        />
      </div>
      <div className="absolute inset-0 bg-card-gradient" />
      <div className="absolute bottom-0 left-0 right-0 p-6">
        {dest.isHiddenGem && <span className="gem-badge mb-2 inline-block">Hidden Gem</span>}
        <p className="text-white/85 text-[11px] font-semibold tracking-[0.14em] uppercase mb-1">
          {dest.province} · {dest.category}
        </p>
        <h3 className={`text-white font-display font-semibold ${large ? "text-2xl" : "text-lg"}`}>
          {dest.name}
        </h3>
        <p className="text-white/85 text-sm mt-1 line-clamp-2">{dest.tagline}</p>
        <div className="flex items-center gap-3 mt-3">
          {Number(dest.avgRating) > 0 && <span className="text-gold-400 text-sm font-semibold">★ {Number(dest.avgRating).toFixed(1)}</span>}
          {(() => {
            const seasons = (dest.bestSeason ?? []).filter((x) => typeof x === "string" && x.length <= 14).slice(0, 2);
            return seasons.length ? <span className="text-white/85 text-xs font-semibold tracking-wide">{seasons.join(" & ")}</span> : null;
          })()}
        </div>
      </div>
      <motion.div
        animate={{ opacity: hovered ? 1 : 0, scale: hovered ? 1 : 0.85 }}
        className="absolute top-4 right-4 w-9 h-9 rounded-full glass-card flex items-center justify-center text-white text-base"
      >→</motion.div>
    </Link>
  );
}
