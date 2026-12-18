// components/affiliate/InsuranceCTA.tsx
import { Shield, ExternalLink } from "lucide-react";

const SAFETYWING_REF = process.env.NEXT_PUBLIC_SAFETYWING_REF ?? "26541776";
const SAFETYWING_URL = `https://safetywing.com/nomad-insurance?referenceID=${SAFETYWING_REF}&utm_source=hideoutnepal&utm_medium=Ambassador&utm_campaign=trek-cta`;

export function InsuranceCTA({ variant = "default" }: { variant?: "default" | "compact" | "inline" }) {
  if (variant === "inline") {
    return (
      <a
        href={SAFETYWING_URL}
        target="_blank"
        rel="sponsored noopener"
        className="inline-flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm underline underline-offset-2"
      >
        <Shield className="w-3.5 h-3.5" />
        Get travel insurance
      </a>
    );
  }

  if (variant === "compact") {
    return (
      <a
        href={SAFETYWING_URL}
        target="_blank"
        rel="sponsored noopener"
        className="block bg-white/[0.04] hover:bg-white/[0.06] border border-white/[0.08] hover:border-emerald-500/30 rounded-lg p-4 transition-all group"
      >
        <div className="flex items-start gap-3">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-md p-2 group-hover:bg-emerald-500/15">
            <Shield className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold mb-0.5">Travel insurance for Nepal</p>
            <p className="text-white/75 text-xs leading-snug">SafetyWing covers altitude trekking, hospital, evacuation. From ~$45/month.</p>
            <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-mono mt-2 group-hover:gap-1.5 transition-all">
              Get a quote <ExternalLink className="w-3 h-3" />
            </span>
          </div>
        </div>
        <p className="text-white/65 text-[10px] mt-3 font-mono uppercase tracking-wider">Affiliate · Hideout Nepal earns a small commission</p>
      </a>
    );
  }

  // Default: full card with feature list
  return (
    <div className="bg-gradient-to-br from-emerald-950/40 to-base-900 border border-emerald-500/20 rounded-xl p-6 my-8">
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-md p-2.5">
          <Shield className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <p className="text-white font-semibold text-lg leading-tight">Get insured before you go</p>
          <p className="text-emerald-400/80 text-xs font-mono uppercase tracking-wider mt-0.5">Recommended: SafetyWing</p>
        </div>
      </div>
      <p className="text-white/70 text-sm leading-relaxed mb-4">
        Nepal trekking insurance should cover altitude up to your trek's max elevation, helicopter evacuation, and hospital care in Kathmandu. SafetyWing's Nomad Insurance includes all three and works with most lodges' partner clinics.
      </p>
      <ul className="space-y-1.5 mb-5">
        {[
          "Altitude coverage up to 4,500m (Elite plan: 6,000m)",
          "Helicopter evacuation included",
          "Cancel any time — no fixed term",
          "From ~$45/month for international travelers",
        ].map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-white/60 text-sm">
            <span className="text-emerald-400 mt-0.5">✓</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <a
        href={SAFETYWING_URL}
        target="_blank"
        rel="sponsored noopener"
        className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-medium px-5 py-2.5 rounded-md text-sm transition-colors"
      >
        Get a SafetyWing quote
        <ExternalLink className="w-4 h-4" />
      </a>
      <p className="text-white/65 text-[10px] mt-4 font-mono uppercase tracking-wider">
        Affiliate disclosure: Hideout Nepal earns a small commission on qualifying purchases. Helps keep our content free.
      </p>
    </div>
  );
}
