import Link from "next/link";
import { NepaliDivider } from "@/components/shared/NepaliDivider";
import { Instagram, Facebook, Phone } from "lucide-react";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { CONTACT_PHONE_E164, CONTACT_PHONE_DISPLAY } from "@/lib/contact";

function TikTokIcon({ size = 17 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3v11.5a4 4 0 1 1-4-4" />
      <path d="M15 3c.4 2.6 2.1 4.4 5 4.6" />
    </svg>
  );
}

// ─── Data ─────────────────────────────────────────────

const footerLinks = {
  Explore: [
    { label: "All Destinations", href: "/destinations" },
    { label: "Hidden Gems", href: "/hidden-gems" },
    { label: "Travel Guides", href: "/guides" },
    { label: "Adventures", href: "/adventures" },
    { label: "Spiritual & Cultural", href: "/spiritual" },
    { label: "By Province", href: "/explore/provinces" },
    { label: "Festivals & Jatras", href: "/festivals" },
    { label: "Kathmandu Valley Jatras", href: "/festivals/kathmandu-valley-jatra" },
  ],
  Trekking: [
    { label: "All Routes", href: "/treks" },
    { label: "EBC Trek", href: "/treks/everest-base-camp" },
    { label: "Annapurna Circuit", href: "/treks/annapurna-circuit" },
    { label: "Manaslu Circuit", href: "/treks/manaslu-circuit" },
    { label: "Permit Guide", href: "/treks#permits" },
  ],
  Plan: [
    { label: "AI Itinerary Planner", href: "/plan" },
    { label: "Visa & Entry", href: "/visa" },
    { label: "Budget Calculator", href: "/plan/budget" },
    { label: "Packing List", href: "/plan/packing" },
  ],
  Community: [
    { label: "Submit a Gem", href: "/community/submit-gem" },
    { label: "Write a Review", href: "/community/review" },
    { label: "Safety Alerts", href: "/safety" },
  ],
  About: [
    { label: "About Hideout Nepal", href: "/about" },
    { label: "Data Sources", href: "/about#data-sources" },
    { label: "Disclaimer", href: "/about#disclaimer" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Contact", href: "/about#contact" },
  ],
};

const socials = [
  { label: "Instagram", href: "https://www.instagram.com/hideoutnepal", Icon: Instagram },
  { label: "Facebook", href: "https://www.facebook.com/share/18wK52N9eC/", Icon: Facebook },
  { label: "TikTok", href: "https://www.tiktok.com/@hideout.nepal", Icon: TikTokIcon },
];

// ─── Footer ───────────────────────────────────────────

export function Footer() {
  return (
    <footer className="bg-[#0a0d11] border-t-[3px] border-t-brand-500">
      <NepaliDivider variant="dhaka" />
      {/* Newsletter banner */}
      <div className="container max-w-[1200px] mx-auto px-5 pt-16 pb-2">
        <div className="bg-[#10294b] border-l-4 border-l-gold-400 rounded-sm p-6 md:p-8 mb-2">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
            <div>
              <p className="text-gold-400 text-xs font-semibold uppercase tracking-[0.2em] mb-2">Newsletter</p>
              <h3 className="text-white font-display font-bold text-2xl md:text-3xl mb-2 leading-tight">The Nepal we wanted to read about, in your inbox.</h3>
              <p className="text-white/85 text-sm leading-relaxed">One thoughtful email a week. Destinations, festivals, practical updates. No spam.</p>
            </div>
            <div className="md:min-w-[320px]">
              <NewsletterSignup source="footer" variant="footer" title="" subtitle="" />
            </div>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="container max-w-[1200px] mx-auto px-5 pt-8 pb-16">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-x-6 gap-y-9 lg:gap-10">

          {/* Brand column */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="block mb-5">
              <img src="/hideout-logo.png" alt="Hideout Nepal" className="drop-shadow-[0_0_3px_rgba(255,255,255,0.95)] drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] h-16 w-auto object-contain" />
            </Link>

            <p className="text-white/75 text-sm leading-relaxed mb-6">
              The premium digital companion for discovering Nepal's hidden side.
              Built by travelers, for travelers.
            </p>

            <a
              href={`tel:${CONTACT_PHONE_E164}`}
              className="inline-flex items-center gap-2 text-white/85 hover:text-white text-sm mb-4 transition-colors"
            >
              <Phone size={15} strokeWidth={1.75} />
              {CONTACT_PHONE_DISPLAY}
            </a>

            {/* Socials */}
            <div className="flex gap-2 flex-wrap">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={social.label}
                  className="w-9 h-9 rounded-sm border border-white/25 flex items-center justify-center text-white/80 hover:text-white hover:bg-brand-500 hover:border-brand-500 transition-all duration-200"
                >
                  <social.Icon size={17} strokeWidth={1.75} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-gold-400 text-xs font-semibold tracking-[0.18em] uppercase mb-4 pb-2 border-b border-white/15">
                {title}
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-white/80 text-sm hover:text-white hover:underline underline-offset-4 decoration-brand-400 transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>


      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/15">
        <div className="container max-w-[1200px] mx-auto px-5 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/65 text-sm text-center sm:text-left">
            © 2026 Hideout Nepal. Made in Kathmandu.
          </p>

          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-white/65 text-xs hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="text-white/65 text-xs hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/sitemap.xml" className="text-white/65 text-xs hover:text-white transition-colors">
              Sitemap
            </Link>

          </div>
        </div>
      </div>
    </footer>
  );
}
