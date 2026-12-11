import type { MetadataRoute } from "next";

import { site } from "@/lib/config/site";
import { getActiveBundles } from "@/lib/services/bundles";
import { getCategories, getAllProducts } from "@/lib/services/catalog";

/**
 * Sitemap (Phase 8 SEO) — static pages, category pages, product pages and
 * live bundles. Draft products never appear; bundle slugs that went
 * inactive drop out on the next regeneration.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url.replace(/\/$/, "");
  const [categories, products, bundles] = await Promise.all([
    getCategories(),
    getAllProducts(),
    getActiveBundles(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/c/all`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/bundles`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/compare`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/login`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/register`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${base}/c/${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${base}/p/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const bundleRoutes: MetadataRoute.Sitemap = bundles.map((b) => ({
    url: `${base}/bundles/${b.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...bundleRoutes];
}
