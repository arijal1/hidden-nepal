import type { Metadata, Viewport } from "next";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";
import { WhatsAppFloating } from "@/components/inquiry/WhatsAppFloating";
import { Cormorant_Garamond, DM_Sans, DM_Mono, Mukta, Bricolage_Grotesque } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { CurrencyProvider } from "@/lib/currency/CurrencyContext";
import { Toaster } from "sonner";
import "@/styles/globals.css";
import "mapbox-gl/dist/mapbox-gl.css";

// ─── Font Configuration ────────────────────────────────
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
  preload: true,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-dm-sans",
  display: "swap",
  preload: true,
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
  preload: false,
});

const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mukta",
  display: "swap",
  preload: false,
});

// ─── Site Metadata ─────────────────────────────────────
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com"
  ),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "Hideout Nepal — Discover Nepal's Best-Kept Secrets",
    template: "%s | Hideout Nepal",
  },
  description:
    "Your trusted travel partner for exploring Nepal. Discover hidden gems, curated itineraries, trekking routes, festivals, and everything you need to plan a memorable trip.",
  keywords: [
    "Nepal travel guide",
    "hidden places in Nepal",
    "Nepal trekking",
    "Nepal itinerary",
    "Nepal hidden gems",
    "Nepal backpacking",
    "Rara Lake",
    "Annapurna Circuit",
    "Everest Base Camp trek",
    "things to do in Nepal",
  ],
  authors: [{ name: "Hideout Nepal" }],
  creator: "Hideout Nepal",
  publisher: "Hideout Nepal",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://hideoutnepal.com",
    siteName: "Hideout Nepal",
    title: "Hideout Nepal — Discover Nepal's Best-Kept Secrets",
    description:
      "Your trusted travel partner for exploring Nepal. Hidden gems, treks, festivals, and curated itineraries from people who know the country.",
    images: [
      {
        url: "/og-home.jpg",
        width: 1200,
        height: 630,
        alt: "Hideout Nepal — Himalayan Horizons Await",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@hideoutnepal",
    creator: "@hideoutnepal",
    title: "Hideout Nepal — Discover Nepal's Best-Kept Secrets",
    description:
      "Your trusted travel partner for exploring Nepal. Hidden gems, treks, festivals, and curated itineraries from people who know the country.",
    images: ["/og-home.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0f0a" },
    { media: "(prefers-color-scheme: light)", color: "#0a0f0a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// ─── Root Layout ───────────────────────────────────────
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${dmSans.variable} ${bricolage.variable} ${dmMono.variable} ${mukta.variable}`}
    >
      <head>
        {/* Preconnect to external origins */}
        <meta name="p:domain_verify" content="6abdb5e062d302fda8e3a58f1e5c5cfe" />
        <link rel="preconnect" href="https://api.mapbox.com" />
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Mapbox GL CSS */}
        <link
          href="https://api.mapbox.com/mapbox-gl-js/v3.8.0/mapbox-gl.css"
          rel="stylesheet"
        />
        {/* Site-wide structured data */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema()) }} />
      </head>
      <body className="text-warm-cream antialiased" style={{ backgroundColor: "#0f1419" }}>
        <ClerkProvider>
          <CurrencyProvider>
          {children}
          <WhatsAppFloating />
          <Toaster
            theme="dark"
            toastOptions={{
              style: {
                background: "rgba(10,15,10,0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "white",
                backdropFilter: "blur(20px)",
              },
            }}
          />
          </CurrencyProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
