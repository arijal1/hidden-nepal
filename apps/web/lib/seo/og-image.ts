const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hideoutnepal.com";

export function buildCoverOgUrl(opts: {
  kicker: string;
  title: string;
  meta?: string;
  subtitle?: string;
  imageUrl?: string | null;
}): string {
  const params = new URLSearchParams({
    kicker: opts.kicker,
    title: opts.title,
  });
  if (opts.meta) params.set("meta", opts.meta);
  if (opts.subtitle) params.set("subtitle", opts.subtitle);
  if (opts.imageUrl) params.set("image", opts.imageUrl);
  return `${SITE_URL}/api/og/cover?${params.toString()}`;
}
