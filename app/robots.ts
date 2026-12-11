import type { MetadataRoute } from "next";

import { site } from "@/lib/config/site";

/**
 * robots (Phase 8 SEO): catalog and content pages are crawlable; the
 * account, checkout, order and admin surfaces are genuinely private —
 * disallowed rather than merely unlisted.
 */
export default function robots(): MetadataRoute.Robots {
  const base = site.url.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api",
          "/account",
          "/checkout",
          "/orders",
          "/wishlist",
          "/login",
          "/register",
          "/restricted",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
