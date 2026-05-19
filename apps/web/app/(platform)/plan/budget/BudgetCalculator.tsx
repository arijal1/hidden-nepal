"use client";

import { useState, useMemo } from "react";

const STYLES = {
  budget: { name: "Backpacker", accom: 8, food: 12, transport: 8, label: "Guesthouses + dal bhat" },
  mid: { name: "Mid-range", accom: 30, food: 25, transport: 15, label: "Hotels + tourist restaurants" },
  comfort: { name: "Comfort", accom: 80, food: 45, transport: 30, label: "Boutique hotels + private transport" },
  luxury: { name: "Luxury", accom: 200, food: 80, transport: 60, label: "5-star + private guide" },
};

const REGIONS = {
  city: { name: "Cities (Kathmandu, Pokhara)", multiplier: 1.0 },
  chitwan: { name: "Chitwan / Lumbini", multiplier: 0.85 },
  trek: { name: "Trekking region", multiplier: 1.2 },
  remote: { name: "Restricted/Remote (Mustang, Dolpo)", multiplier: 1.8 },
};

export function BudgetCalculator() {
  const [days, setDays] = useState(14);
  const [travelers, setTravelers] = useState(2);
  const [style, setStyle] = useState<keyof typeof STYLES>("mid");
  const [region, setRegion] = useState<keyof typeof REGIONS>("trek");
  const [includeFlight, setIncludeFlight] = useState(true);
  const [includeGuide, setIncludeGuide] = useState(false);
  const [includeVisa, setIncludeVisa] = useState(true);

  const result = useMemo(() => {
    const s = STYLES[style];
    const r = REGIONS[region];
    const dailyPerPerson = (s.accom + s.food + s.transport) * r.multiplier;
    const dailyTotal = dailyPerPerson * travelers;
    const accom = s.accom * r.multiplier * days * travelers;
    const food = s.food * r.multiplier * days * travelers;
    const transport = s.transport * r.multiplier * days * travelers;

    let extras: { label: string; cost: number }[] = [];
    if (includeFlight) extras.push({ label: `Intl flight (avg, ${travelers}×)`, cost: 800 * travelers });
    if (includeVisa) extras.push({ label: `Tourist visa (30-day, ${travelers}×)`, cost: 50 * travelers });
    if (includeGuide) extras.push({ label: `Trekking guide+porter (${days} days)`, cost: (35 + 20) * days });
    if (region === "trek") extras.push({ label: "Trek permits (TIMS + park)", cost: 50 * travelers });
    if (region === "remote") extras.push({ label: "Restricted area permits", cost: 500 * travelers });

    const extrasTotal = extras.reduce((sum, e) => sum + e.cost, 0);
    const tripCost = accom + food + transport;
    const grandTotal = tripCost + extrasTotal;

    return { accom, food, transport, tripCost, extras, extrasTotal, grandTotal, dailyPerPerson };
  }, [days, travelers, style, region, includeFlight, includeGuide, includeVisa]);

  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-2xl p-6 md:p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Days slider */}
        <div>
          <label className="text-white/60 text-xs font-mono uppercase tracking-widest mb-3 block">Trip length</label>
          <div className="flex items-center gap-3">
            <input type="range" min="3" max="60" value={days} onChange={(e) => setDays(Number(e.target.value))} className="flex-1 accent-brand-500" />
            <span className="text-white font-display text-2xl min-w-[80px] text-right">{days} days</span>
          </div>
        </div>

        {/* Travelers */}
        <div>
          <label className="text-white/60 text-xs font-mono uppercase tracking-widest mb-3 block">Travelers</label>
          <div className="flex items-center gap-3">
            <input type="range" min="1" max="8" value={travelers} onChange={(e) => setTravelers(Number(e.target.value))} className="flex-1 accent-brand-500" />
            <span className="text-white font-display text-2xl min-w-[80px] text-right">{travelers}</span>
          </div>
        </div>

        {/* Style */}
        <div>
          <label className="text-white/60 text-xs font-mono uppercase tracking-widest mb-3 block">Travel style</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(STYLES).map(([key, s]) => (
              <button key={key} onClick={() => setStyle(key as any)} className={`text-left p-3 rounded-lg border transition-all ${style === key ? "border-brand-500 bg-brand-500/10" : "border-white/[0.08] hover:border-white/20"}`}>
                <p className="text-white text-sm font-medium">{s.name}</p>
                <p className="text-white/40 text-xs">{s.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Region */}
        <div>
          <label className="text-white/60 text-xs font-mono uppercase tracking-widest mb-3 block">Where</label>
          <select value={region} onChange={(e) => setRegion(e.target.value as any)} className="w-full bg-white/[0.04] border border-white/[0.1] rounded-md px-3 py-3 text-white text-sm focus:border-brand-500 outline-none">
            {Object.entries(REGIONS).map(([k, r]) => <option key={k} value={k}>{r.name}</option>)}
          </select>
        </div>
      </div>

      {/* Extras */}
      <div className="border-t border-white/[0.06] pt-6 mb-6">
        <p className="text-white/60 text-xs font-mono uppercase tracking-widest mb-3">Include</p>
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-white/75 text-sm cursor-pointer">
            <input type="checkbox" checked={includeFlight} onChange={(e) => setIncludeFlight(e.target.checked)} className="accent-brand-500" />
            International flight
          </label>
          <label className="flex items-center gap-2 text-white/75 text-sm cursor-pointer">
            <input type="checkbox" checked={includeVisa} onChange={(e) => setIncludeVisa(e.target.checked)} className="accent-brand-500" />
            Visa fee
          </label>
          <label className="flex items-center gap-2 text-white/75 text-sm cursor-pointer">
            <input type="checkbox" checked={includeGuide} onChange={(e) => setIncludeGuide(e.target.checked)} className="accent-brand-500" />
            Trekking guide + porter
          </label>
        </div>
      </div>

      {/* Result */}
      <div className="border-t border-white/[0.06] pt-6">
        <div className="flex items-baseline justify-between mb-4">
          <p className="text-white/40 text-xs font-mono uppercase tracking-widest">Estimated total</p>
          <p className="text-white/40 text-xs">${Math.round(result.dailyPerPerson)}/person/day</p>
        </div>
        <p className="font-display text-brand-400 mb-6" style={{ fontSize: "clamp(2.5rem, 6vw, 4rem)" }}>
          ${result.grandTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </p>

        <div className="space-y-2 text-sm">
          <Row label="Accommodation" value={result.accom} />
          <Row label="Food" value={result.food} />
          <Row label="Local transport" value={result.transport} />
          {result.extras.map((e, i) => <Row key={i} label={e.label} value={e.cost} />)}
        </div>
      </div>

      <p className="text-white/40 text-xs mt-6 leading-relaxed">
        Estimates only. Actual costs vary by season, exact route, and personal spending. Doesn't include souvenirs, alcohol, optional activities, or major equipment purchases. Add 10-15% buffer for unexpected expenses.
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between items-baseline border-b border-white/[0.04] py-1.5">
      <span className="text-white/65">{label}</span>
      <span className="text-white font-mono">${Math.round(value).toLocaleString()}</span>
    </div>
  );
}
