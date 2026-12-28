import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/espace", "/api", "/connexion"] }],
    sitemap: "https://christ-espoir-des-nations.vercel.app/sitemap.xml",
  };
}
