import type { Metadata } from "next";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { AboutThisPage } from "@/components/shared/AboutThisPage";
import { BudgetCalculator } from "./BudgetCalculator";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nepal Trip Budget Calculator",
  description: "Estimate the cost of your Nepal trip — accommodation, permits, food, transport, guides. Real prices from local research.",
};

export default async function BudgetPage() {
  const supabase = await createClient();
  const { data: pricing } = await supabase
    .from("pricing_config")
    .select("category, key, name, data, display_order")
    .eq("is_active", true)
    .order("display_order");

  const grouped: Record<string, any[]> = {};
  (pricing ?? []).forEach((r: any) => {
    if (!grouped[r.category]) grouped[r.category] = [];
    grouped[r.category].push({ id: r.key, name: r.name, ...r.data });
  });

  return (
    <div className="min-h-screen bg-base-950 pb-24">
      <section className="pt-12 pb-10 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[1000px] mx-auto">
          <AnimatedSection>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-400 text-xs font-mono tracking-[0.3em] uppercase">Budget</span>
              <div className="h-px w-16 bg-brand-500/60" />
            </div>
            <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2.5rem, 5vw, 4rem)" }}>
              How much<br /><span className="italic text-brand-400 font-normal">does Nepal cost?</span>
            </h1>
            <p className="text-white/55 text-base font-light mt-5 leading-relaxed max-w-2xl">
              Realistic estimates based on current prices. Nepal is one of the most affordable destinations in Asia — but trekking permits, guides, and remote areas add up quickly.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <div className="container max-w-[1000px] mx-auto px-5 py-14 space-y-14">
        <AnimatedSection>
          <BudgetCalculator pricing={grouped} />
        </AnimatedSection>

        {/* Reference rates */}
        <AnimatedSection>
          <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-5">Reference rates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <RefCard title="Accommodation per night" rows={[
              ["Budget guesthouse (shared bath)", "$5–10"],
              ["Mid-range hotel (private bath)", "$15–40"],
              ["Boutique hotel / lodge", "$60–120"],
              ["Luxury hotel (Kathmandu/Pokhara)", "$150–400"],
              ["Teahouse on trek (basic)", "$3–8"],
              ["Teahouse on trek (Everest/popular)", "$10–25"],
            ]} />
            <RefCard title="Food per meal" rows={[
              ["Local Nepali meal (dal bhat)", "$2–4"],
              ["Tourist restaurant", "$4–10"],
              ["Western restaurant in cities", "$8–20"],
              ["Trekking lunch/dinner", "$5–15"],
              ["Tea / coffee", "$1–3"],
              ["Bottled water", "$0.30–0.80"],
            ]} />
            <RefCard title="Transportation" rows={[
              ["Local bus (long-distance)", "$5–15"],
              ["Tourist bus (KTM-Pokhara)", "$15–25"],
              ["Domestic flight (KTM-Pokhara)", "$100–150"],
              ["Domestic flight (KTM-Lukla)", "$200–250"],
              ["Taxi short ride in city", "$2–5"],
              ["Private car with driver/day", "$60–100"],
            ]} />
            <RefCard title="Permits & fees" rows={[
              ["Tourist visa (30 days)", "$50"],
              ["TIMS card", "$20"],
              ["ACAP permit (Annapurna)", "$30"],
              ["Sagarmatha NP (Everest)", "$30"],
              ["Restricted area (Manaslu, etc.)", "$70–700"],
              ["Chitwan/Bardia NP entry", "$15–25"],
            ]} />
            <RefCard title="Activities" rows={[
              ["Trekking guide per day", "$25–35"],
              ["Porter per day", "$15–25"],
              ["Bhote Koshi rafting", "$85–110"],
              ["Pokhara paragliding", "$80–120"],
              ["Bungee jump (The Last Resort)", "$95"],
              ["Everest helicopter tour", "$1,200–1,800"],
            ]} />
            <RefCard title="Other" rows={[
              ["SIM card with data", "$8–15"],
              ["Travel insurance (essential)", "$30–80/wk"],
              ["Tip culture (10% restaurants)", "common"],
              ["Tip per day for guide", "$5–10"],
              ["Tip per day for porter", "$3–5"],
              ["Souvenirs / pashmina", "$10–50"],
            ]} />
          </div>
        </AnimatedSection>

        {/* Money tips */}
        <AnimatedSection>
          <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-5">Money tips</h2>
          <div className="bg-base-900 border border-white/[0.08] rounded-xl p-6 space-y-3 text-white/75 leading-relaxed">
            <p>• <strong className="text-white">Currency</strong>: Nepali Rupees (NPR). $1 ≈ 132 NPR (varies). Indian Rupees accepted in border towns.</p>
            <p>• <strong className="text-white">ATMs</strong>: Common in Kathmandu/Pokhara. Withdraw before treks — no ATMs on most trails. NPR 35,000 max per transaction, ~NPR 500 fee.</p>
            <p>• <strong className="text-white">Cards</strong>: Mid-range hotels, restaurants in Thamel/Pokhara Lakeside accept Visa/Mastercard. Add 3-4% surcharge typically.</p>
            <p>• <strong className="text-white">USD cash</strong>: Bring for visa-on-arrival ($50), tipping guides/porters, and remote areas. Crisp, recent bills only.</p>
            <p>• <strong className="text-white">Don't haggle</strong> at restaurants. Do haggle at souvenir shops and taxis (without meters). Start at 60% of asking price.</p>
          </div>
        </AnimatedSection>

        <AboutThisPage
          contentType="destination"
          contentName="Nepal trip budget"
          contentSlug="budget"
        />
      </div>
    </div>
  );
}

function RefCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
      <p className="text-white font-medium mb-3">{title}</p>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([label, price]) => (
            <tr key={label} className="border-b border-white/[0.04] last:border-0">
              <td className="py-2 text-white/65">{label}</td>
              <td className="py-2 text-right text-brand-400 font-mono">{price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
