import type { Metadata } from "next";
import Link from "next/link";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { AboutThisPage } from "@/components/shared/AboutThisPage";
import { Plane, MapPin, FileText, Clock, AlertTriangle, Globe, CreditCard, Camera } from "lucide-react";

export const metadata: Metadata = {
  title: "Visa & Entry — How to enter Nepal",
  description: "Tourist visa requirements, fees, entry points, and how to come to Nepal by air or land. Information for every nationality.",
};

// ─── Country eligibility (per Nepal Department of Immigration) ─────────
const VISA_NOT_AVAILABLE_ON_ARRIVAL = [
  "Afghanistan", "Cameroon", "Ethiopia", "Ghana", "Iraq", "Liberia",
  "Nigeria", "Palestine", "Somalia", "Swaziland (Eswatini)", "Syria", "Zimbabwe",
];

const SAARC_VISA_FREE = ["India (no visa needed)", "Bangladesh", "Bhutan", "Maldives", "Pakistan", "Sri Lanka"];

const ENTRY_POINTS = {
  airports: [
    { name: "Tribhuvan International Airport (KTM)", city: "Kathmandu", notes: "Main international gateway. All visa-on-arrival processing." },
    { name: "Gautam Buddha International (BWA)", city: "Bhairahawa", notes: "Limited flights from regional hubs. Visa-on-arrival available." },
    { name: "Pokhara International (PKR)", city: "Pokhara", notes: "Newest international airport (2023). Limited flights currently." },
  ],
  india_borders: [
    { name: "Kakarbhitta", indianSide: "Panitanki", region: "East — Koshi Province", access: "Bus from Siliguri/Darjeeling" },
    { name: "Birgunj", indianSide: "Raxaul", region: "Central — Madhesh Province", access: "Train from Patna/Kolkata" },
    { name: "Sunauli (Belahiya)", indianSide: "Sonauli", region: "West — Lumbini Province", access: "Bus from Gorakhpur" },
    { name: "Nepalgunj (Jamunaha)", indianSide: "Rupaidiha", region: "Mid-West — Lumbini Province", access: "Bus from Lucknow" },
    { name: "Mahendranagar", indianSide: "Banbasa", region: "Far West — Sudurpashchim", access: "Bus from Delhi" },
    { name: "Dhangadhi", indianSide: "Gauriphanta", region: "Far West — Sudurpashchim", access: "Bus from Lucknow" },
  ],
  china_borders: [
    { name: "Rasuwagadhi (Kerung)", chineseSide: "Gyirong", region: "North — Bagmati Province", status: "Open with restrictions; tour group only" },
    { name: "Tatopani (Kodari)", chineseSide: "Khasa/Zhangmu", region: "North — Bagmati Province", status: "Closed since 2015 earthquake" },
  ],
};

const VISA_FEES = [
  { duration: "15 days", price: "USD 30", notes: "Multi-entry tourist visa" },
  { duration: "30 days", price: "USD 50", notes: "Multi-entry tourist visa" },
  { duration: "90 days", price: "USD 125", notes: "Multi-entry tourist visa" },
  { duration: "Children under 10", price: "Free", notes: "When accompanied by visa-holding parent" },
  { duration: "Extension (each 15 days)", price: "USD 45", notes: "Apply at Department of Immigration" },
];

export default function VisaPage() {
  return (
    <div className="min-h-screen bg-base-950 pb-24">
      {/* Hero */}
      <section className="pt-12 pb-10 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[1000px] mx-auto">
          <AnimatedSection>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-brand-400 text-xs font-mono tracking-[0.3em] uppercase">Visa & Entry</span>
              <div className="h-px w-16 bg-brand-500/60" />
            </div>
            <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2.5rem, 5vw, 4rem)" }}>
              How to come<br /><span className="italic text-brand-400 font-normal">to Nepal.</span>
            </h1>
            <p className="text-white/55 text-base font-light mt-5 leading-relaxed max-w-2xl">
              Practical entry information — tourist visas, fees, airports, and land border crossings. Nepal is one of the easiest countries in Asia to enter for most travelers.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <div className="container max-w-[1000px] mx-auto px-5 py-14 space-y-16">

        {/* Quick eligibility */}
        <AnimatedSection>
          <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-5">Which group are you in?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-emerald-400/[0.05] border border-emerald-400/20 rounded-xl p-5">
              <p className="text-emerald-400 text-xs font-mono uppercase tracking-widest mb-2">Group A · No visa needed</p>
              <p className="text-white text-lg font-medium mb-3">SAARC nationals</p>
              <ul className="space-y-1 text-sm text-white/65">
                {SAARC_VISA_FREE.map((c) => <li key={c}>• {c}</li>)}
              </ul>
              <p className="text-white/40 text-xs mt-3 leading-relaxed">Just bring your passport. Indian nationals can also enter with an election ID card.</p>
            </div>

            <div className="bg-brand-500/[0.05] border border-brand-500/20 rounded-xl p-5">
              <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-2">Group B · Visa on arrival</p>
              <p className="text-white text-lg font-medium mb-3">Most nationalities</p>
              <p className="text-white/65 text-sm leading-relaxed mb-3">USA, UK, Canada, Australia, New Zealand, EU countries, Japan, South Korea, Singapore, China, and ~140 other nationalities.</p>
              <p className="text-white/40 text-xs leading-relaxed">Just arrive at Kathmandu airport (or any open border), fill the form, pay the fee in USD cash, get the visa.</p>
            </div>

            <div className="bg-red-400/[0.05] border border-red-400/20 rounded-xl p-5">
              <p className="text-red-400 text-xs font-mono uppercase tracking-widest mb-2">Group C · Pre-approval required</p>
              <p className="text-white text-lg font-medium mb-3">Embassy visa first</p>
              <ul className="space-y-1 text-sm text-white/65">
                {VISA_NOT_AVAILABLE_ON_ARRIVAL.map((c) => <li key={c}>• {c}</li>)}
              </ul>
              <p className="text-white/40 text-xs mt-3 leading-relaxed">Apply at the nearest Nepali embassy or consulate before travel.</p>
            </div>
          </div>
        </AnimatedSection>

        {/* Visa fees */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <CreditCard className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">Tourist visa fees</h2>
          </div>
          <div className="bg-base-900 border border-white/[0.08] rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.08] text-white/40 text-xs font-mono uppercase tracking-widest">
                  <th className="text-left py-3 px-5">Duration</th>
                  <th className="text-left py-3 px-5">Price</th>
                  <th className="text-left py-3 px-5">Notes</th>
                </tr>
              </thead>
              <tbody>
                {VISA_FEES.map((f, i) => (
                  <tr key={i} className="border-b border-white/[0.04] last:border-0">
                    <td className="py-3 px-5 text-white font-medium">{f.duration}</td>
                    <td className="py-3 px-5 text-brand-400 font-mono font-semibold">{f.price}</td>
                    <td className="py-3 px-5 text-white/55 text-sm">{f.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-white/40 text-xs mt-3">Fees in USD cash preferred. EUR, GBP, AUD, CAD, SGD, HKD, CHF, JPY, CNY also accepted at airport exchange counter.</p>
        </AnimatedSection>

        {/* How to apply */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <FileText className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">Three ways to get your visa</h2>
          </div>

          <div className="space-y-3">
            <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
              <div className="flex items-start gap-4">
                <span className="text-brand-400 font-display text-3xl shrink-0 w-10">1</span>
                <div className="flex-1">
                  <p className="text-white font-medium text-lg mb-2">On arrival — easiest</p>
                  <p className="text-white/65 leading-relaxed mb-3">Most travelers do this. Land at Kathmandu airport, follow the "Visa on Arrival" signs.</p>
                  <ol className="space-y-1.5 text-sm text-white/65">
                    <li>1. Fill the arrival card on the plane</li>
                    <li>2. At the airport, use the kiosk to fill the visa application (or get a paper form)</li>
                    <li>3. Pay the fee at the bank counter (USD cash)</li>
                    <li>4. Take the receipt to the immigration counter</li>
                    <li>5. Visa sticker pasted in passport — done</li>
                  </ol>
                  <p className="text-white/40 text-xs mt-3">Time: 20-40 minutes depending on queue. Bring 1 passport photo (or use airport photo booth).</p>
                </div>
              </div>
            </div>

            <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
              <div className="flex items-start gap-4">
                <span className="text-brand-400 font-display text-3xl shrink-0 w-10">2</span>
                <div className="flex-1">
                  <p className="text-white font-medium text-lg mb-2">Online pre-application</p>
                  <p className="text-white/65 leading-relaxed mb-3">Skip the kiosk by pre-filling online up to 15 days before arrival.</p>
                  <p className="text-white/65 text-sm leading-relaxed">Visit <a href="https://nepaliport.immigration.gov.np" target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:underline">nepaliport.immigration.gov.np</a> — fill the form, upload your photo, get a receipt. Show it at the airport along with payment to get your visa sticker faster.</p>
                </div>
              </div>
            </div>

            <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
              <div className="flex items-start gap-4">
                <span className="text-brand-400 font-display text-3xl shrink-0 w-10">3</span>
                <div className="flex-1">
                  <p className="text-white font-medium text-lg mb-2">Embassy/Consulate — for Group C</p>
                  <p className="text-white/65 leading-relaxed">If you're from a country listed in Group C above, apply at the nearest Nepali diplomatic mission before traveling. Process takes 1-2 weeks. Required: passport (6+ months validity), application form, photos, fee, and sometimes return ticket and accommodation proof.</p>
                </div>
              </div>
            </div>
          </div>
        </AnimatedSection>

        {/* Required documents */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <Camera className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">What to bring</h2>
          </div>
          <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5">
            <ul className="space-y-3 text-white/75 leading-relaxed">
              <li className="flex items-start gap-3"><span className="text-brand-400 shrink-0">✓</span><span><strong className="text-white">Passport</strong> — valid for at least 6 months past your arrival date, with 2+ blank pages</span></li>
              <li className="flex items-start gap-3"><span className="text-brand-400 shrink-0">✓</span><span><strong className="text-white">Passport-sized photo</strong> — 1 photo for the visa (35×45mm recommended). Photo booths available at TIA if you forget.</span></li>
              <li className="flex items-start gap-3"><span className="text-brand-400 shrink-0">✓</span><span><strong className="text-white">Visa fee in USD cash</strong> — exact change preferred. Bank counter at airport accepts other major currencies but rate is not optimal.</span></li>
              <li className="flex items-start gap-3"><span className="text-brand-400 shrink-0">✓</span><span><strong className="text-white">Onward/return ticket</strong> — rarely checked, but airlines sometimes require it</span></li>
              <li className="flex items-start gap-3"><span className="text-brand-400 shrink-0">✓</span><span><strong className="text-white">Accommodation address</strong> — for the arrival card (any hotel name works)</span></li>
            </ul>
          </div>
        </AnimatedSection>

        {/* Entry points */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <Plane className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">By air — international airports</h2>
          </div>
          <div className="space-y-2">
            {ENTRY_POINTS.airports.map((a) => (
              <div key={a.name} className="bg-base-900 border border-white/[0.08] rounded-xl p-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium">{a.name}</p>
                    <p className="text-white/55 text-sm mt-0.5">{a.city}</p>
                    <p className="text-white/40 text-xs mt-2 leading-relaxed">{a.notes}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </AnimatedSection>

        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <MapPin className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">By land — India border crossings</h2>
          </div>
          <div className="bg-base-900 border border-white/[0.08] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-white/40 text-xs font-mono uppercase tracking-widest">
                  <th className="text-left py-3 px-5">Nepal Side</th>
                  <th className="text-left py-3 px-5">India Side</th>
                  <th className="text-left py-3 px-5">Region</th>
                  <th className="text-left py-3 px-5">Access</th>
                </tr>
              </thead>
              <tbody>
                {ENTRY_POINTS.india_borders.map((b) => (
                  <tr key={b.name} className="border-b border-white/[0.04] last:border-0">
                    <td className="py-3 px-5 text-white font-medium">{b.name}</td>
                    <td className="py-3 px-5 text-white/70">{b.indianSide}</td>
                    <td className="py-3 px-5 text-white/55 text-xs">{b.region}</td>
                    <td className="py-3 px-5 text-white/55 text-xs">{b.access}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-white/40 text-xs mt-3">All India border crossings issue visa-on-arrival for Group B travelers. Open daily 6am – 10pm (varies). Indian/Nepali nationals cross freely.</p>
        </AnimatedSection>

        <AnimatedSection>
          <h3 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em] mb-5">By land — China border crossings</h3>
          <div className="space-y-2">
            {ENTRY_POINTS.china_borders.map((b) => (
              <div key={b.name} className="bg-base-900 border border-white/[0.08] rounded-xl p-4 flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium">{b.name} ↔ {b.chineseSide}</p>
                  <p className="text-white/55 text-xs mt-1">{b.region}</p>
                </div>
                <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${b.status.startsWith("Open") ? "border-emerald-400/30 text-emerald-400 bg-emerald-400/10" : "border-red-400/30 text-red-400 bg-red-400/10"}`}>
                  {b.status}
                </span>
              </div>
            ))}
          </div>
          <p className="text-white/40 text-xs mt-3">China-Nepal land crossings have restricted access. Most travelers from China enter Nepal by air via Kathmandu.</p>
        </AnimatedSection>

        {/* Trekking permits */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <AlertTriangle className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">Beyond your visa — special permits</h2>
          </div>
          <div className="bg-gold-400/[0.05] border border-gold-400/15 rounded-xl p-5 space-y-4 text-white/75 text-sm leading-relaxed">
            <p>Your tourist visa lets you travel anywhere a Nepali could go — except a few zones. For trekking and some restricted regions, you also need:</p>
            <ul className="space-y-2.5">
              <li><strong className="text-white">TIMS card</strong> — required for trekkers in most areas. NPR 2,000 individual / NPR 1,000 group, from Nepal Tourism Board in Kathmandu or Pokhara.</li>
              <li><strong className="text-white">ACAP</strong> — Annapurna Conservation Area Permit. NPR 3,000 for foreigners.</li>
              <li><strong className="text-white">Sagarmatha NP Entry</strong> — Everest region. NPR 3,000.</li>
              <li><strong className="text-white">Restricted Area Permits</strong> — required for Upper Mustang, Upper Dolpo, Manaslu, Tsum Valley, Kanchenjunga, Nar/Phu, Tibetan border zones. Must trek with a licensed guide and minimum 2 trekkers. USD 100-500 depending on region and duration.</li>
            </ul>
            <p className="text-white/55 text-xs">Always verify current fees with Nepal Tourism Board (ntb.gov.np) before your trip.</p>
          </div>
        </AnimatedSection>

        {/* Extension info */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <Clock className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">Extending your stay</h2>
          </div>
          <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5 space-y-3 text-white/75 leading-relaxed">
            <p>Tourist visas can be extended up to <strong className="text-white">150 days total per calendar year</strong>.</p>
            <p>Apply at the Department of Immigration:</p>
            <ul className="space-y-1.5 text-sm text-white/65">
              <li>• <strong className="text-white">Kathmandu office:</strong> Kalikasthan, Anamnagar (near Putalisadak)</li>
              <li>• <strong className="text-white">Pokhara office:</strong> Lakeside (much shorter queues than Kathmandu)</li>
            </ul>
            <p className="text-sm">Extension fees: USD 45 for 15 days, USD 3 per additional day. Bring passport, photos, current visa.</p>
            <p className="text-white/40 text-xs">Tip: extensions in Pokhara are typically faster (1 hour vs half-day in Kathmandu).</p>
          </div>
        </AnimatedSection>

        {/* Useful contacts */}
        <AnimatedSection>
          <div className="flex items-center gap-3 mb-5">
            <Globe className="text-brand-400" size={18} strokeWidth={1.75} />
            <h2 className="text-brand-400 text-xs font-mono uppercase tracking-[0.3em]">Official sources</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <a href="https://nepaliport.immigration.gov.np" target="_blank" rel="noopener noreferrer" className="bg-base-900 border border-white/[0.08] rounded-xl p-4 hover:border-white/20 transition-all">
              <p className="text-white font-medium">Department of Immigration ↗</p>
              <p className="text-white/55 text-xs mt-1">nepaliport.immigration.gov.np — visa pre-application portal</p>
            </a>
            <a href="https://www.mofa.gov.np" target="_blank" rel="noopener noreferrer" className="bg-base-900 border border-white/[0.08] rounded-xl p-4 hover:border-white/20 transition-all">
              <p className="text-white font-medium">Ministry of Foreign Affairs ↗</p>
              <p className="text-white/55 text-xs mt-1">mofa.gov.np — list of Nepali embassies worldwide</p>
            </a>
            <a href="https://www.tourism.gov.np" target="_blank" rel="noopener noreferrer" className="bg-base-900 border border-white/[0.08] rounded-xl p-4 hover:border-white/20 transition-all">
              <p className="text-white font-medium">Department of Tourism ↗</p>
              <p className="text-white/55 text-xs mt-1">tourism.gov.np — trekking permits and fees</p>
            </a>
            <a href="https://www.ntb.gov.np" target="_blank" rel="noopener noreferrer" className="bg-base-900 border border-white/[0.08] rounded-xl p-4 hover:border-white/20 transition-all">
              <p className="text-white font-medium">Nepal Tourism Board ↗</p>
              <p className="text-white/55 text-xs mt-1">ntb.gov.np — TIMS cards and trekking info</p>
            </a>
          </div>
        </AnimatedSection>

        <AboutThisPage
          contentType="destination"
          contentName="Nepal visa & entry"
          contentSlug="visa"
          sources={[
            { name: "Department of Immigration Nepal", url: "https://nepaliport.immigration.gov.np" },
            { name: "Ministry of Foreign Affairs Nepal", url: "https://www.mofa.gov.np" },
            { name: "Nepal Tourism Board", url: "https://www.ntb.gov.np" },
          ]}
        />
      </div>
    </div>
  );
}
