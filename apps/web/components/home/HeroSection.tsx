"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function HeroSection({ destinationCount, trekCount }: { destinationCount?: number; trekCount?: number } = {}) {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handler = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <section className="relative h-screen min-h-[700px] overflow-hidden">
      {/* BG image with parallax */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: `translateY(${scrollY * 0.3}px) scale(1.1)`,
          backgroundImage: "url('https://images.unsplash.com/photo-1605640840605-14ac1855827b?w=2000&q=85')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Subtle gradient overlay — keeps photo visible */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(15,18,23,0.35) 0%, rgba(15,18,23,0.1) 30%, rgba(15,18,23,0.88) 100%)",
        }}
      />

      {/* Content */}
      <div className="relative h-full container flex flex-col justify-end pb-24 lg:pb-28">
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
          >
            Nepal, off the main trail.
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
            placeholder="Search a lake, trek or festival"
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
          <span className="text-sm text-white/65">
            {destinationCount ?? 48} destinations · {trekCount ?? 20} treks · 7 provinces
          </span>
        </div>
      </div>

      {/* Scroll cue */}
      <div
        className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1"
        style={{ opacity: scrollY > 80 ? 0 : 1, transition: "opacity 0.3s" }}
      >
        <div className="w-px h-8 bg-gradient-to-b from-white/40 to-transparent animate-pulse" />
      </div>
    </section>
  );
}
