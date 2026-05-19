"use client";

import { useState, useMemo } from "react";

// ─── Pricing data (sourced from current Nepal travel research, late 2025) ──
const STYLES = {
  budget: { name: "Backpacker", accom: 8, food: 12, transport: 8, desc: "Guesthouses, dal bhat, local buses" },
  mid: { name: "Mid-range", accom: 30, food: 25, transport: 18, desc: "Hotels, tourist restaurants" },
  comfort: { name: "Comfort", accom: 80, food: 45, transport: 35, desc: "Boutique stays, private cars" },
  luxury: { name: "Luxury", accom: 220, food: 90, transport: 70, desc: "5-star, private guide & driver" },
};

const REGIONS = {
  city: { name: "Cities only (Kathmandu, Pokhara)", multiplier: 1.0 },
  chitwan: { name: "Chitwan / Bardia (jungle)", multiplier: 0.9 },
  cultural: { name: "Cultural circuit (KTM+Pokhara+Lumbini)", multiplier: 1.0 },
  trek: { name: "Trekking region (with teahouses)", multiplier: 1.25 },
  remote: { name: "Restricted / Remote (Mustang, Dolpo, Manaslu)", multiplier: 1.7 },
};

const SEASONS = {
  peak: { name: "Peak (Mar-May, Sep-Nov)", multiplier: 1.15, note: "Best weather, +15% prices, crowded" },
  shoulder: { name: "Shoulder (Feb, Jun, Dec)", multiplier: 1.0, note: "Quieter, decent weather" },
  off: { name: "Off-season (Jul-Aug monsoon, Jan)", multiplier: 0.8, note: "Cheapest, less ideal weather" },
};

const FLIGHTS = [
  { id: "ktm-pkr", name: "Kathmandu ↔ Pokhara", price: 130 },
  { id: "ktm-lukla", name: "Kathmandu ↔ Lukla (Everest)", price: 220 },
  { id: "pkr-jomsom", name: "Pokhara ↔ Jomsom (Mustang)", price: 200 },
  { id: "ktm-nepalgunj", name: "Kathmandu ↔ Nepalgunj", price: 180 },
  { id: "ktm-bhairahawa", name: "Kathmandu ↔ Bhairahawa (Lumbini)", price: 140 },
];

const TREKS = [
  { id: "ebc", name: "Everest Base Camp", days: 12, permits: 50, lukla: true },
  { id: "ac", name: "Annapurna Circuit", days: 12, permits: 50, lukla: false },
  { id: "abc", name: "Annapurna Base Camp", days: 8, permits: 30, lukla: false },
  { id: "manaslu", name: "Manaslu Circuit (restricted)", days: 14, permits: 200, lukla: false },
  { id: "mustang", name: "Upper Mustang (restricted)", days: 10, permits: 500, lukla: false },
  { id: "langtang", name: "Langtang Valley", days: 7, permits: 50, lukla: false },
  { id: "poonhill", name: "Poon Hill (Ghorepani)", days: 4, permits: 30, lukla: false },
];

const ACTIVITIES = [
  { id: "raft-bhote", name: "Bhote Koshi rafting (1 day)", price: 95 },
  { id: "raft-sun", name: "Sun Koshi expedition (9 days)", price: 850 },
  { id: "para", name: "Sarangkot paragliding (30 min)", price: 95 },
  { id: "bungee-tlr", name: "Bungee — The Last Resort", price: 95 },
  { id: "bungee-cliff", name: "Bungee — The Cliff (Kushma)", price: 105 },
  { id: "zip-pkr", name: "Pokhara ZipFlyer (zipline)", price: 75 },
  { id: "safari", name: "Chitwan 2-day jungle safari", price: 220 },
  { id: "heli-ebc", name: "Everest Helicopter Tour", price: 1300 },
  { id: "mtb-anna", name: "Annapurna MTB tour (5 days)", price: 600 },
  { id: "cooking", name: "Kathmandu cooking class", price: 35 },
];

// ─── Calculator ────────────────────────────────────────────
export function BudgetCalculator() {
  const [days, setDays] = useState(14);
  const [travelers, setTravelers] = useState(2);
  const [style, setStyle] = useState<keyof typeof STYLES>("mid");
  const [region, setRegion] = useState<keyof typeof REGIONS>("trek");
  const [season, setSeason] = useState<keyof typeof SEASONS>("peak");
  const [includeVisa, setIncludeVisa] = useState(true);
  const [includeGuide, setIncludeGuide] = useState(false);
  const [includePorter, setIncludePorter] = useState(false);
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [includeRental, setIncludeRental] = useState(false);
  const [selectedFlights, setSelectedFlights] = useState<Set<string>>(new Set());
  const [selectedTrek, setSelectedTrek] = useState<string>("");
  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(new Set());

  const result = useMemo(() => {
    const s = STYLES[style];
    const r = REGIONS[region];
    const ss = SEASONS[season];
    const mult = r.multiplier * ss.multiplier;

    // Core costs
    const accom = s.accom * mult * days * travelers;
    const food = s.food * mult * days * travelers;
    const transport = s.transport * mult * days * travelers;

    const extras: { label: string; cost: number }[] = [];
    if (includeVisa) extras.push({ label: `Tourist visa (30-day) × ${travelers}`, cost: 50 * travelers });
    if (includeInsurance) extras.push({ label: `Travel insurance × ${travelers}`, cost: Math.round(days / 7 * 50) * travelers });

    // Internal flights
    selectedFlights.forEach(fid => {
      const f = FLIGHTS.find(x => x.id === fid);
      if (f) extras.push({ label: `${f.name} (round trip) × ${travelers}`, cost: f.price * travelers });
    });

    // Trek package
    if (selectedTrek) {
      const t = TREKS.find(x => x.id === selectedTrek);
      if (t) {
        extras.push({ label: `${t.name} permits × ${travelers}`, cost: t.permits * travelers });
        if (includeGuide) extras.push({ label: `Trekking guide (${t.days} days)`, cost: 35 * t.days });
        if (includePorter) extras.push({ label: `Porter (${t.days} days)`, cost: 20 * t.days });
      }
    } else {
      if (includeGuide) extras.push({ label: `Guide (${days} days)`, cost: 35 * days });
      if (includePorter) extras.push({ label: `Porter (${days} days)`, cost: 20 * days });
    }

    // Equipment rental (for trekking)
    if (includeRental) extras.push({ label: `Trek equipment rental × ${travelers}`, cost: 80 * travelers });

    // Activities
    selectedActivities.forEach(aid => {
      const a = ACTIVITIES.find(x => x.id === aid);
      if (a) extras.push({ label: `${a.name} × ${travelers}`, cost: a.price * travelers });
    });

    const extrasTotal = extras.reduce((sum, e) => sum + e.cost, 0);
    const baseTotal = accom + food + transport;
    const grandTotal = baseTotal + extrasTotal;

    return {
      accom, food, transport,
      baseTotal, extras, extrasTotal, grandTotal,
      dailyPerPerson: (s.accom + s.food + s.transport) * mult,
      seasonNote: ss.note,
    };
  }, [days, travelers, style, region, season, includeVisa, includeGuide, includePorter, includeInsurance, includeRental, selectedFlights, selectedTrek, selectedActivities]);

  const toggleFlight = (id: string) => {
    const next = new Set(selectedFlights);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedFlights(next);
  };
  const toggleActivity = (id: string) => {
    const next = new Set(selectedActivities);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedActivities(next);
  };

  // Breakdown for chart
  const chartItems = [
    { label: "Accommodation", value: result.accom, color: "#d97706" },
    { label: "Food", value: result.food, color: "#4a7c4e" },
    { label: "Local transport", value: result.transport, color: "#2a5d8f" },
    { label: "Extras", value: result.extrasTotal, color: "#9a8f80" },
  ];

  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-2xl p-6 md:p-8 space-y-8">
      {/* Trip basics */}
      <Section title="Trip basics">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label>Trip length</Label>
            <div className="flex items-center gap-3">
              <input type="range" min="3" max="60" value={days} onChange={(e) => setDays(Number(e.target.value))} className="flex-1 accent-brand-500" />
              <span className="text-white font-display text-2xl min-w-[100px] text-right">{days} days</span>
            </div>
          </div>
          <div>
            <Label>Travelers</Label>
            <div className="flex items-center gap-3">
              <input type="range" min="1" max="10" value={travelers} onChange={(e) => setTravelers(Number(e.target.value))} className="flex-1 accent-brand-500" />
              <span className="text-white font-display text-2xl min-w-[60px] text-right">{travelers}</span>
            </div>
          </div>
        </div>
      </Section>

      {/* Style */}
      <Section title="Travel style">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {Object.entries(STYLES).map(([k, s]) => (
            <button key={k} onClick={() => setStyle(k as any)} className={`text-left p-3 rounded-lg border transition-all ${style === k ? "border-brand-500 bg-brand-500/10" : "border-white/[0.08] hover:border-white/20"}`}>
              <p className="text-white text-sm font-medium">{s.name}</p>
              <p className="text-white/40 text-[10px] mt-1 leading-tight">{s.desc}</p>
              <p className="text-brand-400 text-xs mt-1 font-mono">${s.accom + s.food + s.transport}/day</p>
            </button>
          ))}
        </div>
      </Section>

      {/* Region + Season */}
      <Section title="Where and when">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Region</Label>
            <select value={region} onChange={(e) => setRegion(e.target.value as any)} className={inputCls}>
              {Object.entries(REGIONS).map(([k, r]) => <option key={k} value={k}>{r.name} {r.multiplier !== 1.0 && `(×${r.multiplier})`}</option>)}
            </select>
          </div>
          <div>
            <Label>Season</Label>
            <select value={season} onChange={(e) => setSeason(e.target.value as any)} className={inputCls}>
              {Object.entries(SEASONS).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}
            </select>
            <p className="text-white/40 text-xs mt-1">{result.seasonNote}</p>
          </div>
        </div>
      </Section>

      {/* Trek selection */}
      <Section title="Are you trekking?">
        <select value={selectedTrek} onChange={(e) => setSelectedTrek(e.target.value)} className={inputCls}>
          <option value="">No trek planned</option>
          {TREKS.map(t => <option key={t.id} value={t.id}>{t.name} — {t.days} days, ${t.permits} permits</option>)}
        </select>
        {selectedTrek && (
          <div className="flex flex-wrap gap-3 mt-3">
            <Check label="Hire guide ($35/day)" checked={includeGuide} onChange={setIncludeGuide} />
            <Check label="Hire porter ($20/day)" checked={includePorter} onChange={setIncludePorter} />
            <Check label="Rent equipment ($80/person)" checked={includeRental} onChange={setIncludeRental} />
          </div>
        )}
      </Section>

      {/* Internal flights */}
      <Section title="Internal flights">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {FLIGHTS.map(f => (
            <button key={f.id} onClick={() => toggleFlight(f.id)} className={`flex items-center justify-between text-sm p-3 rounded-lg border transition-all ${selectedFlights.has(f.id) ? "border-brand-500 bg-brand-500/10" : "border-white/[0.08] hover:border-white/20"}`}>
              <span className="text-white">{f.name}</span>
              <span className="text-brand-400 font-mono text-xs">${f.price}/person</span>
            </button>
          ))}
        </div>
      </Section>

      {/* Activities */}
      <Section title="Activities (add what interests you)">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {ACTIVITIES.map(a => (
            <button key={a.id} onClick={() => toggleActivity(a.id)} className={`flex items-center justify-between text-sm p-3 rounded-lg border transition-all ${selectedActivities.has(a.id) ? "border-brand-500 bg-brand-500/10" : "border-white/[0.08] hover:border-white/20"}`}>
              <span className="text-white text-left">{a.name}</span>
              <span className="text-brand-400 font-mono text-xs whitespace-nowrap ml-2">${a.price}/person</span>
            </button>
          ))}
        </div>
      </Section>

      {/* Always-add extras */}
      <Section title="Extras">
        <div className="flex flex-wrap gap-3">
          <Check label="Tourist visa ($50/person)" checked={includeVisa} onChange={setIncludeVisa} />
          <Check label="Travel insurance (~$50/week)" checked={includeInsurance} onChange={setIncludeInsurance} />
        </div>
      </Section>

      {/* Results */}
      <div className="border-t border-white/[0.08] pt-6">
        <div className="flex items-baseline justify-between mb-4 flex-wrap gap-2">
          <p className="text-white/40 text-xs font-mono uppercase tracking-widest">Estimated total</p>
          <p className="text-white/40 text-xs">~${Math.round(result.dailyPerPerson)}/person/day before extras</p>
        </div>
        <p className="font-display text-brand-400 mb-2" style={{ fontSize: "clamp(2.5rem, 6vw, 4rem)" }}>
          ${result.grandTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </p>
        <p className="text-white/40 text-sm mb-6">For {travelers} {travelers === 1 ? "traveler" : "travelers"}, {days} days, {SEASONS[season].name.toLowerCase()}</p>

        {/* Visual breakdown bar */}
        <div className="flex h-3 rounded-full overflow-hidden mb-3">
          {chartItems.filter(i => i.value > 0).map((item) => (
            <div key={item.label} style={{ width: `${(item.value / result.grandTotal) * 100}%`, background: item.color }} />
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-6">
          {chartItems.filter(i => i.value > 0).map((item) => (
            <div key={item.label} className="text-xs">
              <div className="flex items-center gap-1.5 mb-0.5"><span className="w-2 h-2 rounded-full" style={{ background: item.color }} /><span className="text-white/55">{item.label}</span></div>
              <p className="text-white font-mono">${Math.round(item.value).toLocaleString()}</p>
            </div>
          ))}
        </div>

        {/* Line items */}
        <details className="bg-white/[0.02] rounded-lg p-4">
          <summary className="text-white/70 text-sm cursor-pointer">Detailed breakdown</summary>
          <div className="space-y-1.5 text-sm mt-3">
            <Row label={`Accommodation (${days}n × ${travelers}p)`} value={result.accom} />
            <Row label={`Food (${days}n × ${travelers}p)`} value={result.food} />
            <Row label={`Local transport`} value={result.transport} />
            {result.extras.map((e, i) => <Row key={i} label={e.label} value={e.cost} />)}
          </div>
        </details>
      </div>

      <p className="text-white/35 text-xs leading-relaxed pt-4 border-t border-white/[0.06]">
        Prices reflect late 2025 research averaged across Kathmandu, Pokhara, and trekking regions. Real costs vary by exact route, season, group dynamics, and personal spending. Add 10-15% buffer for unexpected expenses. Always verify current rates before booking — fuel and inflation move prices each year.
      </p>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────
const inputCls = "w-full bg-white/[0.04] border border-white/[0.1] rounded-md px-3 py-2.5 text-white text-sm focus:border-brand-500 outline-none";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-3">{title}</h3>
      {children}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-white/60 text-xs font-mono uppercase tracking-wider mb-2 block">{children}</label>;
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-white/75 text-sm cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-brand-500" />
      {label}
    </label>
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
