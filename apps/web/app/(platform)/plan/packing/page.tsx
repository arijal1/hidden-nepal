import type { Metadata } from "next";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { AboutThisPage } from "@/components/shared/AboutThisPage";
import { PackingChecklist } from "./PackingChecklist";

export const metadata: Metadata = {
  title: "Nepal Packing Lists",
  description: "What to pack for Nepal — categorized by trip type. General travel, trekking, adventure sports, and seasonal essentials.",
};

const LISTS = {
  documents: {
    title: "Documents & money",
    icon: "📋",
    items: [
      "Passport (6+ months validity, 2 blank pages)",
      "Visa fee in USD cash ($30/$50/$125)",
      "Passport-sized photo (1, for visa)",
      "Travel insurance documents (essential — see Disclaimer)",
      "Printed flight/hotel bookings",
      "Emergency contacts list",
      "Health insurance card",
      "Driver's license (international permit if renting)",
      "Credit/debit cards (notify bank of travel)",
      "USD cash for tips and remote areas ($200-500)",
      "Backup wallet with copies of documents",
    ],
  },
  generalClothing: {
    title: "General clothing",
    icon: "👕",
    items: [
      "Light cotton t-shirts (3-5)",
      "Long-sleeve shirts (2-3)",
      "Lightweight pants / hiking trousers (2)",
      "Shorts for lowlands (1-2)",
      "Fleece or warm sweater",
      "Light rain jacket",
      "Modest clothing for temples (covered shoulders/knees)",
      "Underwear and socks (7+ pairs)",
      "Comfortable walking shoes",
      "Flip-flops / sandals",
      "Hat / cap (sun protection)",
      "Buff or scarf (dust, sun, cold)",
    ],
  },
  trekking: {
    title: "Trekking gear (3,000m+ treks)",
    icon: "🥾",
    items: [
      "Sturdy waterproof hiking boots (broken in)",
      "Down jacket (rated to -10°C for high altitude)",
      "Insulated waterproof jacket / hardshell",
      "Thermal base layers (top + bottom)",
      "Fleece mid-layer",
      "Trekking pants (quick-dry, 2 pairs)",
      "Waterproof rain pants",
      "Merino wool socks (4-5 pairs)",
      "Sock liners (prevent blisters)",
      "Gaiters (snow / high altitude)",
      "Warm hat / beanie",
      "Sun hat with neck protection",
      "Sunglasses (UV protection, glacier rating)",
      "Glove liners + warm gloves",
      "Trekking poles (highly recommended)",
      "Backpack 40-65L (with rain cover)",
      "Daypack 20-30L",
      "Sleeping bag rated -10°C (or rent in Thamel)",
      "Sleeping bag liner",
      "Headlamp + spare batteries",
    ],
  },
  health: {
    title: "Health & first aid",
    icon: "💊",
    items: [
      "Personal medications (with prescriptions)",
      "Diamox/acetazolamide (altitude sickness — consult doctor)",
      "Ibuprofen / paracetamol",
      "Anti-diarrhea medication (Imodium, Pepto)",
      "Oral rehydration salts (ORS)",
      "Water purification tablets or filter",
      "Hand sanitizer (multiple small bottles)",
      "Sunscreen SPF 50+ (high-altitude sun is intense)",
      "Lip balm with SPF",
      "Moisturizer (high altitude is dry)",
      "Insect repellent (DEET-based for jungle)",
      "Band-aids and blister treatment",
      "Antiseptic wipes",
      "Throat lozenges (Khumbu cough is real)",
      "Tissues / toilet paper",
      "Wet wipes",
      "Earplugs (for teahouse nights)",
    ],
  },
  tech: {
    title: "Tech & accessories",
    icon: "🔌",
    items: [
      "Smartphone + charger",
      "Universal travel adapter (Nepal uses Type C, D, M)",
      "Power bank (10,000+ mAh — vital on treks)",
      "Camera + spare batteries",
      "Solar charger (optional but useful on treks)",
      "Headphones",
      "Watch with altimeter (optional)",
      "Plastic bags for waterproofing electronics",
      "Quick-dry travel towel",
      "Daypack / packable shopping bag",
      "Padlock for hotel rooms",
      "Notebook + pen",
    ],
  },
  seasonal: {
    title: "Season-specific",
    icon: "🌤",
    items: [
      "Spring (Mar-May): Same as standard. Layer for warm days, cool nights.",
      "Monsoon (Jun-Aug): Heavy-duty rain jacket, waterproof bag covers, quick-dry everything. Leeches in lowlands.",
      "Autumn (Sep-Nov): Best season. Standard kit, slightly warmer layers for high passes.",
      "Winter (Dec-Feb): Extra down layers, mittens not gloves, traction devices for icy trails. Pokhara/Kathmandu still mild.",
    ],
  },
  whatNot: {
    title: "What NOT to bring",
    icon: "❌",
    items: [
      "Drones — restricted, require permits, often confiscated",
      "Plastic bottled water — banned in many areas, bring filter",
      "Large amounts of cash — ATMs available in cities",
      "Expensive jewelry — leave at home",
      "Single-use plastics — Nepal has a ban movement",
      "Heavy denim jeans — uncomfortable and slow to dry",
      "Too much luggage — domestic flights have 15kg limit",
      "Camo/military clothing — culturally inappropriate",
    ],
  },
};

export default function PackingPage() {
  return (
    <div className="min-h-screen bg-base-950 pb-24">
      <section className="pt-12 pb-10 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[1000px] mx-auto">
          <AnimatedSection>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-400 text-xs font-mono tracking-[0.3em] uppercase">Packing</span>
              <div className="h-px w-16 bg-brand-500/60" />
            </div>
            <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2.5rem, 5vw, 4rem)" }}>
              What to bring<br /><span className="italic text-brand-400 font-normal">to Nepal.</span>
            </h1>
            <p className="text-white/55 text-base font-light mt-5 leading-relaxed max-w-2xl">
              Tick off items as you pack. Most trekking gear can be rented in Thamel (Kathmandu) for $1-3/day — useful if you only need cold-weather kit for one trek.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <div className="container max-w-[1000px] mx-auto px-5 py-14 space-y-8">
        {Object.entries(LISTS).map(([key, list]) => (
          <AnimatedSection key={key}>
            <PackingChecklist storageKey={key} title={list.title} icon={list.icon} items={list.items} />
          </AnimatedSection>
        ))}

        <AboutThisPage
          contentType="destination"
          contentName="Nepal packing list"
          contentSlug="packing"
        />
      </div>
    </div>
  );
}
