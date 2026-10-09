import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/og/"],
        disallow: ["/admin", "/admin/", "/api/", "/sign-in", "/sign-up"],
      },
    ],
    sitemap: "https://hideoutnepal.com/sitemap.xml",
    host: "https://hideoutnepal.com",
  };
}
