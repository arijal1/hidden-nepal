"use client";

import { EmojiIcon } from "@/components/shared/EmojiIcon";
import Link from "next/link";
import { useState } from "react";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

// ─── AI Planner Teaser ────────────────────────────────

export function PlannerTeaser() {
  const [days, setDays] = useState(7);
  const [budget, setBudget] = useState(800);
  const [style, setStyle] = useState("Adventure");

  return (
    <section className="py-20 px-5 relative overflow-hidden bg-[#F5F2EC]">
      
      <div className="container max-w-[680px] mx-auto relative">
        <AnimatedSection className="text-center mb-12 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-3 mb-5">
            <div className="h-px w-10 bg-brand-600/10" />
            <span className="text-brand-600 text-xs font-mono tracking-[0.3em] uppercase">Chapter 05 · Plan</span>
            <div className="h-px w-10 bg-brand-600/10" />
          </div>
          <h2 className="font-display text-[#14161A] leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2rem, 4.5vw, 3.5rem)" }}>
            Your trip,<br />
            <span className="italic text-brand-600 font-normal">drafted in minutes.</span>
          </h2>
          <p className="text-[#14161A]/80 text-base font-light mt-5 max-w-md mx-auto leading-relaxed">
            Tell us your days, budget, and style. We'll plan the rest.
          </p>
        </AnimatedSection>

        <AnimatedSection delay={0.1}>
          <div className="paper-card p-8 rounded-3xl">
            <Slider
              label="DAYS"
              min={3} max={30} value={days}
              displayValue={`${days} days`}
              onChange={setDays}
              color="#ff7b7b"
            />
            <Slider
              label="BUDGET"
              min={300} max={5000} step={100} value={budget}
              displayValue={`$${budget} USD`}
              onChange={setBudget}
              color="#f2b33d"
            />
            <div className="mb-6">
              <p className="text-[#14161A]/80 text-xs font-mono tracking-widest uppercase mb-3">TRAVEL STYLE</p>
              <div className="flex flex-wrap gap-2">
                {["Adventure", "Cultural", "Luxury", "Backpacker", "Photography"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className={`px-4 py-2 rounded-full border text-sm transition-all duration-200 ${
                      style === s
                        ? "border-brand-600/40 bg-brand-600/10 text-brand-600"
                        : "border-[#14161A]/15 text-[#14161A]/80 hover:border-[#14161A]/15 hover:text-[#14161A]/70"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <Link
              href={`/plan?days=${days}&budget=${budget}&style=${style}`}
              className="btn-primary w-full flex items-center justify-center gap-2 py-4 rounded-xl text-base"
            >
              <EmojiIcon glyph="✦" size={16} className="mr-2" /> Generate {days}-Day {style} Itinerary
            </Link>
            <p className="text-[#14161A]/70 text-xs text-center mt-3 font-mono">
              Includes transport, accommodation & hidden gems
            </p>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}

function Slider({ label, min, max, step = 1, value, displayValue, onChange, color }: any) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="mb-6">
      <div className="flex justify-between mb-2">
        <span className="text-[#14161A]/80 text-xs font-mono tracking-widest uppercase">{label}</span>
        <span className="text-sm font-mono font-medium" style={{ color }}>{displayValue}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="w-full h-1.5 rounded-full outline-none cursor-pointer"
        style={{
          accentColor: color,
          background: `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, rgba(20,22,26,0.12) ${pct}%, rgba(20,22,26,0.12) 100%)`,
        }}
      />
    </div>
  );
}

// ─── Festival Calendar ────────────────────────────────

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const FESTIVALS = [
  { name: "Dashain", month: 9, color: "#e0a022" },
  { name: "Tihar", month: 10, color: "#f2b33d" },
  { name: "Holi", month: 2, color: "#e9c46a" },
  { name: "Indra Jatra", month: 8, color: "#c8283c" },
  { name: "Shivaratri", month: 1, color: "#6b4c7d" },
  { name: "Buddha Jayanti", month: 4, color: "#f2b33d" },
];

export function FestivalCalendar() {
  return (
    <section className="py-20 px-5">
      <div className="container max-w-[1200px] mx-auto">
        <AnimatedSection className="mb-10">
          <p className="text-[#9a6a00] text-[10px] font-mono tracking-widest uppercase mb-3">Culture & Festivals</p>
          <h2 className="text-display-md text-[#14161A]">Nepal's living culture</h2>
        </AnimatedSection>

        <AnimatedSection delay={0.1} className="grid grid-cols-12 gap-2 mb-12">
          {MONTHS.map((m, i) => {
            const fest = FESTIVALS.find(f => f.month === i);
            return (
              <div
                key={m}
                className="rounded-xl p-3 text-center border transition-colors cursor-pointer"
                style={{
                  background: fest ? `${fest.color}18` : "rgba(255,255,255,0.02)",
                  borderColor: fest ? `${fest.color}35` : "rgba(255,255,255,0.06)",
                }}
              >
                <p className="text-[#14161A]/70 text-[10px] font-mono mb-1">{m}</p>
                {fest && <p style={{ color: fest.color }} className="text-[9px] font-semibold leading-tight">{fest.name}</p>}
              </div>
            );
          })}
        </AnimatedSection>

        <AnimatedSection delay={0.15}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#14161A]/[0.05] rounded-2xl overflow-hidden">
            {[
              { icon: "🙏", title: "Spirituality", desc: "Hindu & Buddhist temples, rituals, and pilgrimages woven into daily life" },
              { icon: "🎭", title: "Festivals", desc: "50+ festivals a year — from Dashain to Indra Jatra, each with centuries of history" },
              { icon: "🍛", title: "Local Food", desc: "Dal Bhat, Momo, Sel Roti — taste Nepal's authentic culinary heritage" },
            ].map((item) => (
              <div key={item.title} className="bg-white p-8 hover:bg-[#14161A]/[0.05] transition-colors cursor-pointer">
                <div className="mb-4 text-brand-600"><EmojiIcon glyph={item.icon} size={30} /></div>
                <h3 className="text-[#14161A] font-display font-semibold text-xl mb-2">{item.title}</h3>
                <p className="text-[#14161A]/80 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}

// ─── Safety Banner ────────────────────────────────────

export function SafetyBanner() {
  return (
    <section className="py-4 px-5 bg-[#F2B33D]/15 border-y border-[#9a6a00]/40">
      <div className="container max-w-[1200px] mx-auto flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse-slow" />
          <span className="text-[#14161A]/70 text-[10px] font-mono tracking-widest uppercase">Live Safety</span>
        </div>
        <div className="flex gap-6 flex-1 flex-wrap">
          {[
            { status: "✓", label: "No active weather alerts", color: "text-brand-600" },
            { status: "✓", label: "Major roads: Open", color: "text-brand-600" },
            { status: "⚠", label: "Monsoon advisory active Jun–Sep", color: "text-[#9a6a00]" },
          ].map((item, i) => (
            <span key={i} className={`text-sm flex items-center gap-1.5 ${item.color}`}>
              {item.status} {item.label}
            </span>
          ))}
        </div>
        <Link href="/safety" className="text-[10px] font-mono text-gold-500/60 border border-[#9a6a00]/40 rounded-full px-3 py-1 hover:text-[#9a6a00] transition-colors whitespace-nowrap">
          VIEW ALL ALERTS
        </Link>
      </div>
    </section>
  );
}

// ─── Home CTA ─────────────────────────────────────────

export function HomeCTA() {
  return (
    <section className="py-28 px-5 relative overflow-hidden text-center">
      <div
        className="absolute inset-0 opacity-15"
        style={{ backgroundImage: "url(https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Khumbutse%2C_Changtse%2C_Everest%2C_Nuptse_from_Kala_Patthar.jpg/1600px-Khumbutse%2C_Changtse%2C_Everest%2C_Nuptse_from_Kala_Patthar.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}
      />
      <div className="absolute inset-0 bg-aurora" />
      <div className="relative max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-3 mb-8">
          <div className="h-px w-10 bg-brand-500/60" />
          <span className="text-brand-400 text-[11px] font-mono tracking-[0.35em] uppercase">The Mountains Are Calling</span>
          <div className="h-px w-10 bg-brand-500/60" />
        </div>
        <h2 className="font-display text-white leading-[0.98] tracking-[-0.02em] mb-6" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
          Nepal is waiting.<br />
          <span className="italic text-brand-400 font-normal">Are you?</span>
        </h2>
        <p className="text-white/75 text-base font-light mb-10 max-w-md mx-auto leading-relaxed">
          Pack lightly. Walk slowly. The best Nepal is the one nobody told you about.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/plan" className="btn-primary px-10 py-4 rounded-xl text-base flex items-center gap-2">
            Start Planning for Free
          </Link>
          <Link href="/destinations" className="btn-ghost px-10 py-4 rounded-xl text-base">
            Browse Destinations
          </Link>
        </div>
      </div>
    </section>
  );
}
