import Link from "next/link";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";

// ─── Data ─────────────────────────────────────────────

const footerLinks = {
  Explore: [
    { label: "All Destinations", href: "/destinations" },
    { label: "Hidden Gems", href: "/hidden-gems" },
    { label: "By Province", href: "/explore/provinces" },
    { label: "Near Me", href: "/nearby" },
    { label: "Seasonal Guide", href: "/explore/seasons" },
    { label: "Festivals & Jatras", href: "/festivals" },
    { label: "Kathmandu Valley Jatras", href: "/festivals/kathmandu-valley-jatra" },
  ],
  Trekking: [
    { label: "All Routes", href: "/treks" },
    { label: "EBC Trek", href: "/treks/everest-base-camp" },
    { label: "Annapurna Circuit", href: "/treks/annapurna-circuit" },
    { label: "Manaslu Circuit", href: "/treks/manaslu-circuit" },
    { label: "Permit Guide", href: "/treks/permits" },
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
    { label: "Privacy", href: "/about#data-collection" },
    { label: "Contact", href: "/about#contact" },
  ],
};

const socials = [
  { label: "Instagram", href: "https://instagram.com/hiddennepal", icon: "📸" },
  { label: "YouTube", href: "https://youtube.com/@hiddennepal", icon: "▶" },
  { label: "X (Twitter)", href: "https://x.com/hiddennepal", icon: "✕" },
  { label: "Facebook", href: "https://facebook.com/hiddennepal", icon: "f" },
];

// ─── Footer ───────────────────────────────────────────

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-black/30">
      {/* Newsletter banner */}
      <div className="container max-w-[1200px] mx-auto px-5 pt-16 pb-2">
        <div className="bg-gradient-to-br from-brand-500/10 to-base-950 border border-white/[0.06] rounded-2xl p-6 md:p-8 mb-2">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
            <div>
              <p className="text-brand-400 text-[10px] font-mono uppercase tracking-[0.3em] mb-2">Newsletter</p>
              <h3 className="text-white font-display text-2xl md:text-3xl mb-2 leading-tight">The Nepal we wanted to read about — in your inbox.</h3>
              <p className="text-white/55 text-sm leading-relaxed">One thoughtful email a week. Destinations, festivals, practical updates. No spam.</p>
            </div>
            <div className="md:min-w-[320px]">
              <NewsletterSignup source="footer" variant="footer" title="" subtitle="" />
            </div>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="container max-w-[1200px] mx-auto px-5 pt-8 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">

          {/* Brand column */}
          <div className="lg:col-span-1">
            <Link href="/" className="block mb-5">
              <img src="/hideout-logo.png" alt="Hideout Nepal" className="h-16 w-auto object-contain" />
            </Link>

            <p className="text-white/35 text-sm leading-relaxed mb-6">
              The premium digital companion for discovering Nepal's hidden side.
              Built by travelers, for travelers.
            </p>

            {/* Socials */}
            <div className="flex gap-2 flex-wrap">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={social.label}
                  className="w-9 h-9 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-white/40 hover:text-white/80 hover:bg-white/[0.09] hover:border-white/20 transition-all duration-200 text-xs"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white/25 text-[10px] font-mono tracking-[0.2em] uppercase mb-4">
                {title}
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-white/45 text-sm hover:text-white/80 transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter */}
        <div className="mt-16 p-8 rounded-2xl border border-white/[0.07] bg-brand-500/[0.04]">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-white font-display text-xl font-medium mb-1">
                Nepal, delivered to your inbox
              </h3>
              <p className="text-white/40 text-sm">
                New hidden gems, seasonal guides, safety alerts. No spam, ever.
              </p>
            </div>
            <div className="flex gap-3 w-full md:w-auto">
              <input
                type="email"
                placeholder="you@email.com"
                className="flex-1 md:w-64 bg-white/[0.06] border border-white/[0.1] rounded-xl px-4 py-3 text-white placeholder:text-white/25 text-sm outline-none focus:border-brand-500/50 transition-colors"
              />
              <button className="btn-primary px-5 py-3 rounded-xl text-sm whitespace-nowrap">
                Subscribe ✦
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/[0.05]">
        <div className="container max-w-[1200px] mx-auto px-5 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/20 text-sm text-center sm:text-left">
            © 2025 Hideout Nepal. Made with ♥ in Kathmandu.
          </p>

          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-white/20 text-xs hover:text-white/50 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="text-white/20 text-xs hover:text-white/50 transition-colors">
              Terms
            </Link>
            <Link href="/sitemap.xml" className="text-white/20 text-xs hover:text-white/50 transition-colors">
              Sitemap
            </Link>
            <div className="flex gap-1 ml-2">
              {["🇳🇵", "EN", "नेपाली"].map((item, i) => (
                <button
                  key={i}
                  className="px-2.5 py-1 bg-white/[0.04] border border-white/[0.07] rounded-md text-white/30 text-[11px] font-mono hover:text-white/60 transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
