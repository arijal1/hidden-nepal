import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Hideout Nepal collects, uses, and protects your information.",
  alternates: { canonical: "https://hideoutnepal.com/privacy" },
};

const LAST_UPDATED = "21 May 2026";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-base-950 pb-24">
      <section className="pt-12 pb-10 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[820px] mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-brand-400 text-xs font-mono tracking-[0.3em] uppercase">Legal</span>
            <div className="h-px w-16 bg-brand-500/60" />
          </div>
          <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            Privacy Policy
          </h1>
          <p className="text-white/70 text-sm font-mono mt-4">Last updated: {LAST_UPDATED}</p>
        </div>
      </section>

      <div className="container max-w-[820px] mx-auto px-5 py-12">
        <article className="prose prose-invert max-w-none [&_h2]:text-brand-400 [&_h2]:text-xs [&_h2]:font-mono [&_h2]:uppercase [&_h2]:tracking-[0.3em] [&_h2]:mt-12 [&_h2]:mb-4 [&_h3]:text-white [&_h3]:text-xl [&_h3]:font-display [&_h3]:mt-8 [&_h3]:mb-3 [&_p]:text-white/75 [&_p]:leading-relaxed [&_p]:mb-4 [&_ul]:text-white/75 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:leading-relaxed [&_a]:text-brand-400 [&_a]:no-underline hover:[&_a]:underline">

          <p>
            Hideout Nepal ("we", "us", "our") respects your privacy. This policy explains what information we collect when you visit <strong>hideoutnepal.com</strong>, how we use it, and your rights regarding your data.
          </p>

          <h2>1. Who we are</h2>
          <p>
            Hideout Nepal is an independent travel discovery platform operated from Sydney, Australia. We provide editorial content, trip planning tools, and curated recommendations for travelers visiting Nepal.
          </p>

          <h2>2. Information we collect</h2>

          <h3>Information you provide directly</h3>
          <ul>
            <li><strong>Email address</strong> when you subscribe to our newsletter or send an inquiry</li>
            <li><strong>Name, phone number, country, travel dates</strong> when you submit an inquiry form</li>
            <li><strong>Messages you send us</strong> via inquiry forms, WhatsApp, or email</li>
            <li><strong>Account information</strong> if you sign up (email, name) via Clerk authentication</li>
          </ul>

          <h3>Information collected automatically</h3>
          <ul>
            <li><strong>Usage data</strong>: pages visited, time on site, referring URL</li>
            <li><strong>Device data</strong>: browser type, operating system, screen size</li>
            <li><strong>Approximate location</strong>: country/region derived from IP address (we do not store full IP addresses; we hash them for spam prevention only)</li>
            <li><strong>Affiliate link clicks</strong>: we record when you click affiliate partner links so we can understand which content drives bookings</li>
          </ul>

          <h2>3. How we use your information</h2>
          <ul>
            <li>Respond to inquiries and provide travel recommendations</li>
            <li>Send our newsletter (only if you opted in)</li>
            <li>Improve the website, content, and trip planning tools</li>
            <li>Analyze affiliate performance and traffic patterns</li>
            <li>Prevent spam, fraud, and abuse</li>
            <li>Comply with legal obligations</li>
          </ul>

          <h2>4. Cookies and tracking</h2>
          <p>
            We use minimal cookies — primarily for authentication (Clerk) and for affiliate tracking to identify which page led to a booking. We do not use advertising cookies or sell your data to advertisers. We may add analytics tools in future (e.g. Google Analytics, Plausible), which would be disclosed here.
          </p>

          <h2>5. Affiliate partnerships</h2>
          <p>
            When you click affiliate links on our site (e.g. Booking.com hotel listings), our partners may receive your click data and IP address as part of standard internet operations. If you complete a booking, we may earn a small commission. This does not affect the price you pay. We disclose these relationships near every affiliate link.
          </p>

          <h2>6. Who we share data with</h2>
          <ul>
            <li><strong>Supabase</strong> — our database and hosting provider (data stored in the EU/US)</li>
            <li><strong>Clerk</strong> — authentication provider (only if you create an account)</li>
            <li><strong>Vercel</strong> — application hosting provider</li>
            <li><strong>Resend</strong> — email delivery (newsletter and inquiry notifications)</li>
            <li><strong>Anthropic</strong> — AI provider (when you use our AI itinerary planner; your inputs are processed but not stored long-term by Anthropic)</li>
            <li><strong>Affiliate partners</strong> — when you click their links (e.g. Booking.com, CJ Affiliate)</li>
          </ul>
          <p>
            We do not sell your personal information. We only share data with the above service providers as necessary to operate the website.
          </p>

          <h2>7. How long we keep data</h2>
          <ul>
            <li><strong>Newsletter subscribers</strong>: until you unsubscribe</li>
            <li><strong>Inquiry submissions</strong>: up to 2 years from last contact, then deleted</li>
            <li><strong>Affiliate click logs</strong>: 12 months (anonymized — no IP, only country)</li>
            <li><strong>Account data</strong>: until you delete your account</li>
          </ul>

          <h2>8. Your rights</h2>
          <p>
            Under the <strong>Australian Privacy Act 1988</strong> and the <strong>EU GDPR</strong> (if you're in Europe), you have the right to:
          </p>
          <ul>
            <li>Access the information we hold about you</li>
            <li>Correct inaccurate information</li>
            <li>Delete your information (the "right to be forgotten")</li>
            <li>Withdraw consent at any time (e.g. unsubscribe from emails)</li>
            <li>Object to certain uses of your data</li>
            <li>Lodge a complaint with the <a href="https://www.oaic.gov.au" target="_blank" rel="noopener">Office of the Australian Information Commissioner (OAIC)</a></li>
          </ul>
          <p>
            To exercise any of these rights, email <a href="mailto:hello@hideoutnepal.com">hello@hideoutnepal.com</a>. We respond within 30 days.
          </p>

          <h2>9. Data security</h2>
          <p>
            We use industry-standard security measures: HTTPS encryption, hashed sensitive data (IP addresses, etc.), row-level security in our database, and access controls. No system is 100% secure, but we work hard to protect your information.
          </p>

          <h2>10. Children's privacy</h2>
          <p>
            Hideout Nepal is intended for adults (18+). We do not knowingly collect data from anyone under 16. If you believe we have inadvertently collected such information, please contact us and we will delete it promptly.
          </p>

          <h2>11. Changes to this policy</h2>
          <p>
            We may update this policy occasionally to reflect changes in our practices or for legal reasons. We'll update the "Last updated" date at the top. For significant changes, we'll notify newsletter subscribers by email.
          </p>

          <h2>12. Contact us</h2>
          <p>
            Questions about this policy or your data? Email <a href="mailto:hello@hideoutnepal.com">hello@hideoutnepal.com</a>.
          </p>

        </article>
      </div>
    </div>
  );
}
