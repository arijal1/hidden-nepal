// Builds the public slide image URLs for a carousel (rendered by /api/og/carousel).
const SITE = "https://hideoutnepal.com";

export type CarouselSlideIn = { headline: string; body?: string; image?: string };

export function carouselUrls(slides: CarouselSlideIn[], credits: string[]): string[] {
  const total = slides.length + (credits.length ? 1 : 0);
  const urls = slides.map((s, i) =>
    `${SITE}/api/og/carousel?kind=slide&n=${i + 1}&total=${total}&h=${encodeURIComponent(s.headline)}&b=${encodeURIComponent(s.body ?? "")}${s.image ? `&image=${encodeURIComponent(s.image)}` : ""}`
  );
  if (credits.length) urls.push(`${SITE}/api/og/carousel?kind=credits&credits=${encodeURIComponent(credits.join("|"))}`);
  return urls;
}

export const isWikimediaHost = (u: string) => { try { return /(^|\.)wikimedia\.org$/.test(new URL(u).hostname); } catch { return false; } };
