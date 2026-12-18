import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing use of Hideout Nepal.",
  alternates: { canonical: "https://hideoutnepal.com/terms" },
};

const LAST_UPDATED = "21 May 2026";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-base-950 pb-24">
      <section className="pt-12 pb-10 px-5 border-b border-white/[0.06]">
        <div className="container max-w-[820px] mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-brand-400 text-xs font-mono tracking-[0.3em] uppercase">Legal</span>
            <div className="h-px w-16 bg-brand-500/60" />
          </div>
          <h1 className="font-display text-white leading-[1.05] tracking-[-0.01em]" style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            Terms of Service
          </h1>
          <p className="text-white/70 text-sm font-mono mt-4">Last updated: {LAST_UPDATED}</p>
        </div>
      </section>

      <div className="container max-w-[820px] mx-auto px-5 py-12">
        <article className="prose prose-invert max-w-none [&_h2]:text-brand-400 [&_h2]:text-xs [&_h2]:font-mono [&_h2]:uppercase [&_h2]:tracking-[0.3em] [&_h2]:mt-12 [&_h2]:mb-4 [&_h3]:text-white [&_h3]:text-xl [&_h3]:font-display [&_h3]:mt-8 [&_h3]:mb-3 [&_p]:text-white/75 [&_p]:leading-relaxed [&_p]:mb-4 [&_ul]:text-white/75 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:leading-relaxed [&_a]:text-brand-400 [&_a]:no-underline hover:[&_a]:underline">

          <p>
            Welcome to Hideout Nepal. By accessing or using <strong>hideoutnepal.com</strong>, you agree to these Terms of Service. If you don't agree, please don't use the site.
          </p>

          <h2>1. About this service</h2>
          <p>
            Hideout Nepal is an independent travel discovery platform providing editorial content, trip planning tools (including AI-assisted recommendations), curated destination and operator listings, and affiliate links to third-party booking platforms.
          </p>
          <p>
            We are <strong>not</strong> a travel agent, tour operator, hotel, or booking provider. We do not handle bookings, payments, or refunds. We provide information and links to third parties who do.
          </p>

          <h2>2. Eligibility</h2>
          <p>
            You must be at least 18 years old to use this site. By using Hideout Nepal, you confirm you meet this requirement.
          </p>

          <h2>3. Content accuracy and disclaimers</h2>
          <p>
            We work hard to keep our content accurate. However:
          </p>
          <ul>
            <li>Travel information changes (visa rules, prices, trail conditions, festivals) — always verify with official sources before traveling</li>
            <li>AI-generated itineraries are suggestions, not professional travel advice</li>
            <li>Operator listings are based on publicly available information; we don't certify quality or safety</li>
            <li>Festival dates and costs are estimates and may vary</li>
            <li>Trekking and adventure activities involve inherent risks; consult medical professionals and obtain appropriate insurance</li>
          </ul>
          <p>
            <strong>You use Hideout Nepal at your own risk.</strong> We're not liable for any loss, injury, or inconvenience arising from your reliance on our content.
          </p>

          <h2>4. Affiliate links and bookings</h2>
          <p>
            Some links on this site (clearly labeled "Sponsored" or with a disclosure icon) are affiliate links. If you make a purchase through them, we may earn a commission at no extra cost to you.
          </p>
          <p>
            When you book accommodation, tours, or other services through these links, your transaction is with the third party (e.g. Booking.com), not with us. We're not responsible for:
          </p>
          <ul>
            <li>Quality of accommodation or services</li>
            <li>Booking cancellations, refunds, or disputes</li>
            <li>Price changes between click and booking</li>
            <li>Third-party privacy practices</li>
          </ul>

          <h2>5. User submissions</h2>
          <p>
            If you submit content (e.g. inquiries, reviews, "submit a gem" forms), you agree:
          </p>
          <ul>
            <li>Your submission is truthful and your own work</li>
            <li>You grant us a non-exclusive, royalty-free license to use, modify, and publish your submission on Hideout Nepal</li>
            <li>We can remove submissions at our discretion</li>
            <li>You won't submit illegal, hateful, defamatory, or spam content</li>
          </ul>

          <h2>6. Newsletter</h2>
          <p>
            If you subscribe to our newsletter, you'll receive periodic emails about destinations, festivals, and travel tips. You can unsubscribe at any time via the link in any email.
          </p>

          <h2>7. Intellectual property</h2>
          <p>
            All content on Hideout Nepal (text, design, code, original photography) is owned by us or used with permission. You may:
          </p>
          <ul>
            <li>Share links to our pages</li>
            <li>Quote brief passages with attribution and link to source</li>
          </ul>
          <p>You may not:</p>
          <ul>
            <li>Copy substantial portions of our content without permission</li>
            <li>Use our content for commercial purposes without consent</li>
            <li>Scrape, mirror, or republish our database</li>
            <li>Use our brand name, logo, or design elements</li>
          </ul>
          <p>
            Photos from Wikimedia, Unsplash, and other sources retain their original licenses.
          </p>

          <h2>8. AI tools</h2>
          <p>
            We offer AI-powered features (itinerary planning, recommendations). These are powered by third-party AI providers (e.g. Anthropic Claude). AI outputs are:
          </p>
          <ul>
            <li>Suggestions only, not guaranteed travel advice</li>
            <li>Sometimes incorrect or outdated — verify before relying on them</li>
            <li>Not a substitute for professional planning, medical advice, or local guides</li>
          </ul>

          <h2>9. Acceptable use</h2>
          <p>You agree not to:</p>
          <ul>
            <li>Use automated tools to scrape, crawl, or harvest data from the site</li>
            <li>Attempt to gain unauthorized access to our systems</li>
            <li>Submit malicious code, spam, or abusive content</li>
            <li>Misrepresent your identity or affiliation</li>
            <li>Interfere with the proper functioning of the site</li>
          </ul>

          <h2>10. Account terms (if you sign up)</h2>
          <ul>
            <li>You're responsible for keeping your login credentials secure</li>
            <li>You're responsible for activity on your account</li>
            <li>We can suspend or close accounts that violate these terms</li>
            <li>You can delete your account anytime by emailing us</li>
          </ul>

          <h2>11. Service availability</h2>
          <p>
            We provide Hideout Nepal "as is" — without warranties. We work to keep the site online but occasional downtime, errors, or feature changes may occur. We're not liable for any inconvenience.
          </p>

          <h2>12. Limitation of liability</h2>
          <p>
            To the maximum extent allowed by Australian law, Hideout Nepal and its operators are not liable for any indirect, incidental, or consequential losses arising from your use of the site or reliance on its content. Our total liability for any direct claim is limited to AU$100.
          </p>
          <p>
            Nothing in these terms limits rights you have under the Australian Consumer Law that cannot be excluded.
          </p>

          <h2>13. Changes to these terms</h2>
          <p>
            We may update these terms occasionally. Significant changes will be announced on the site or by email to newsletter subscribers. Continued use after changes means you accept the updated terms.
          </p>

          <h2>14. Governing law</h2>
          <p>
            These terms are governed by the laws of <strong>New South Wales, Australia</strong>. Any disputes will be handled in courts located in NSW.
          </p>

          <h2>15. Contact</h2>
          <p>
            Questions or concerns? Email <a href="mailto:hello@hideoutnepal.com">hello@hideoutnepal.com</a>.
          </p>

        </article>
      </div>
    </div>
  );
}
