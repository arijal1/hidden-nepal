// Custom next/image loader: resizes on the image CDNs themselves so our small server does no image work.
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  const q = quality ?? 75;
  if (!/^https?:\/\//.test(src)) return src; // local /public files are served as-is
  try {
    const u = new URL(src);
    if (u.hostname === "images.unsplash.com") {
      u.searchParams.set("w", String(width));
      u.searchParams.set("q", String(q));
      u.searchParams.set("auto", "format");
      u.searchParams.set("fit", "crop");
      return u.toString();
    }
    if (u.hostname === "res.cloudinary.com") {
      return src.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
    }
    if (u.hostname === "upload.wikimedia.org") {
      const m = u.pathname.match(/^\/wikipedia\/commons\/(?!thumb\/)([0-9a-f]\/[0-9a-f]{2})\/(.+)$/);
      if (m) {
        const file = m[2];
        const ext = file.split(".").pop()?.toLowerCase();
        const tail = ext === "svg" ? `${width}px-${file}.png` : `${width}px-${file}`;
        return `${u.origin}/wikipedia/commons/thumb/${m[1]}/${file}/${tail}`;
      }
      return src;
    }
    return src;
  } catch {
    return src;
  }
}
