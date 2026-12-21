"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";

const WORDS = ["Nepal,", "off", "the", "main", "trail."];

export function HeroSection({ destinationCount, trekCount }: { destinationCount?: number; trekCount?: number } = {}) {
  const bgRef = useRef<HTMLDivElement>(null);
  const ridgeRefs = useRef<(SVGGElement | null)[]>([]);
  const cueRef = useRef<HTMLDivElement>(null);

  // Scroll effects write straight to the DOM in one rAF per frame: no React re-renders while scrolling.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const y = window.scrollY;
      if (y > 1200) return;
      if (bgRef.current) bgRef.current.style.transform = `translate3d(0, ${y * 0.3}px, 0) scale(1.1)`;
      const f = [0.06, 0.14, 0.24];
      ridgeRefs.current.forEach((g, i) => { if (g) g.style.transform = `translate3d(0, ${-y * f[i] * 0.4}px, 0)`; });
      if (cueRef.current) cueRef.current.style.opacity = y > 80 ? "0" : "1";
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="relative h-screen min-h-[700px] overflow-hidden">
      {/* BG image with parallax (optimised, preloaded for fast first paint) */}
      <div ref={bgRef} className="absolute inset-0 will-change-transform bg-[#171b22]" style={{ transform: "scale(1.1)" }}>
        <Image
          src="https://images.unsplash.com/photo-1605640840605-14ac1855827b?w=1600&q=70"
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          quality={65}
          className="object-cover"
        />
      </div>

      {/* Subtle gradient overlay — keeps photo visible */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(15,18,23,0.35) 0%, rgba(15,18,23,0.1) 30%, rgba(15,18,23,0.88) 100%)",
        }}
      />

      {/* Content */}
      <div className="relative z-20 h-full container flex flex-col justify-end" style={{ paddingBottom: "calc(max(22vh, 130px) + 1.25rem)" }}>
        {/* Prayer flags */}
        <svg
          className="absolute right-6 top-28 hidden md:block w-[260px] opacity-90"
          viewBox="0 0 260 70"
          aria-hidden="true"
        >
          <path d="M2 14 Q130 44 258 10" stroke="#e8e2d4" strokeWidth="1.5" fill="none" />
          {["#2b6cb0", "#f4f1ea", "#d7263d", "#2f8f5b", "#f2b33d"].map((c, i) => (
            <rect
              key={c}
              x={20 + i * 46}
              y={22 + (i === 2 ? 6 : i === 1 || i === 3 ? 3 : 0)}
              width="34"
              height="42"
              fill={c}
              className="flag-wave"
              style={{ animationDelay: `${i * 0.3}s`, transformOrigin: `${20 + i * 46}px 20px` }}
            />
          ))}
        </svg>

        <div style={{ animation: "fadeUp 1s cubic-bezier(0.22,1,0.36,1) 0.15s both" }}>
          <p className="text-white/85 text-xs font-semibold tracking-[0.16em] mb-5">
            HIDEOUT NEPAL · TRAVEL GUIDE · <span className="deva normal-case tracking-normal text-[15px]">लुकेको नेपाल</span>
          </p>
          <h1
            className="font-display text-white leading-[0.98] tracking-[-0.02em] max-w-[11em]"
            style={{ fontSize: "clamp(3rem, 8.4vw, 8rem)" }}
            aria-label="Nepal, off the main trail."
          >
            {WORDS.map((w, i) => (
              <span key={w} aria-hidden className="inline-block overflow-hidden align-bottom pb-[0.12em] mr-[0.22em]">
                <span className="word-rise inline-block" style={{ animationDelay: `${0.15 + i * 0.09}s` }}>{w}</span>
              </span>
            ))}
          </h1>
        </div>

        <form
          action="/search"
          method="get"
          className="mt-8 flex w-full max-w-[640px]"
          style={{ animation: "fadeUp 1s cubic-bezier(0.22,1,0.36,1) 0.5s both" }}
        >
          <label htmlFor="hero-q" className="sr-only">Search a lake, trek or festival</label>
          <input
            id="hero-q"
            name="q"
            type="search"
            placeholder="Search Nepal"
            className="min-h-[56px] flex-1 min-w-0 bg-white px-5 text-base-950 placeholder:text-base-500 outline-none rounded-l-sm"
          />
          <button type="submit" className="min-h-[56px] bg-brand-500 hover:bg-brand-600 text-white px-7 font-semibold rounded-r-sm transition-colors">
            Search
          </button>
        </form>

        <div
          className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-white/90"
          style={{ animation: "fadeIn 1s ease-out 0.9s both" }}
        >
          <Link href="/explore" className="font-semibold underline underline-offset-4 decoration-2 hover:text-brand-400">Open the map →</Link>
          <Link href="/plan" className="font-semibold underline underline-offset-4 decoration-2 hover:text-brand-400">Plan a trip →</Link>
          <span className="hidden sm:inline text-sm text-white/65">
            {destinationCount ?? 48} destinations · {trekCount ?? 20} treks · 7 provinces
          </span>
        </div>
      </div>

      {/* Layered ridgelines: draw in on load, drift at different speeds on scroll */}
      <svg className="absolute inset-x-0 bottom-0 z-10 w-full h-[22vh] min-h-[130px] pointer-events-none" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <g ref={(el) => { ridgeRefs.current[0] = el; }}>
          <path d="M0 150L80 120L160 140L260 90L340 125L430 70L520 118L610 95L700 140L790 85L880 130L980 60L1070 120L1160 100L1250 140L1340 105L1440 130V220H0Z" fill="rgba(15,18,23,0.55)" />
          <path className="ridge-draw" pathLength={1} d="M0 150L80 120L160 140L260 90L340 125L430 70L520 118L610 95L700 140L790 85L880 130L980 60L1070 120L1160 100L1250 140L1340 105L1440 130" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </g>
        <g ref={(el) => { ridgeRefs.current[1] = el; }}>
          <path d="M0 175L110 140L210 165L320 120L430 160L540 135L640 170L760 125L880 165L990 130L1100 170L1210 140L1320 168L1440 150V220H0Z" fill="rgba(15,18,23,0.78)" />
        </g>
        <g ref={(el) => { ridgeRefs.current[2] = el; }}>
          <path d="M0 200L150 175L290 195L430 170L580 198L720 180L880 200L1030 176L1180 198L1320 182L1440 196V221H0Z" fill="#0f1217" />
        </g>
      </svg>

      {/* Scroll cue */}
      <div
        ref={cueRef}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 transition-opacity duration-300"
      >
        <div className="w-px h-8 bg-gradient-to-b from-white/40 to-transparent animate-pulse" />
      </div>
    </section>
  );
}
