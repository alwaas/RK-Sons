import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rkandsons.in";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/feed.xml"],
        disallow: [
          "/admin",
          "/api/",
          "/checkout",
          "/account",
          "/order-success",
          "/cart",
          "/wishlist",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
