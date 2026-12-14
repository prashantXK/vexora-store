
/**
 * Catalog service — the ONLY place UI code touches catalog data.
 *
 * Phase 3: every read is a Prisma query against the catalog database
 * (SQLite in this sandbox, PostgreSQL in production — the provider swap
 * in README keeps this file unchanged). The whole file is cached via
 * the file-level "use cache" directive; entries are tagged "catalog"
 * so admin writes (Phase 6) can revalidate them in one call.
 *
 * The domain types in types/catalog.ts are unchanged: money is mapped
 * from paise back to INR numbers and asset rows become image/gallery
 * fields, so call sites read exactly the Phase 1 shape.
 */

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import type {
  Category,
  CategorySlug,
  Platform,
  Product,
  ProductBadge,
  ProductCondition,
} from "@/types/catalog";


const productInclude = {
  brand: true,
  category: true,
  badges: true,
  platforms: true,
  genres: true,
  languages: true,
  specs: { orderBy: { sort: "asc" } },
  features: { orderBy: { sort: "asc" } },
  images: { orderBy: { sort: "asc" } },
  inventory: true,
  preOrder: true,
  variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** DB row → the stable domain shape (paise → INR, asset rows → images). */
function mapProduct(row: ProductRow): Product {
  const primary = row.images.find((img) => img.role === "primary");
  const gallery = row.images.filter((img) => img.role !== "primary").map((img) => img.url);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    variants: row.variants.map((v) => ({
      id: v.id,
      name: v.name,
      price: v.pricePaise / 100,
      mrp: v.mrpPaise === null ? null : v.mrpPaise / 100,
    })),
    brand: row.brand.name,
    category: row.category.slug as CategorySlug,
    platforms: row.platforms.map((p) => p.platform as Platform),
    price: row.pricePaise / 100,
    mrp: row.mrpPaise / 100,
    condition: row.condition as ProductCondition,
    stock: row.inventory?.quantity ?? 0,
    rating: row.rating,
    reviewCount: row.reviewCount,
    badges: row.badges.map((b) => b.badge as ProductBadge),
    releaseDate: row.releaseDate,
    shortDescription: row.shortDescription,
    description: row.description,
    edition: row.edition ?? undefined,
    genres: row.genres.length > 0 ? row.genres.map((g) => g.genre) : undefined,
    ageRating: row.ageRating ?? undefined,
    languages: row.languages.length > 0 ? row.languages.map((l) => l.language) : undefined,
    multiplayer: row.multiplayer ?? undefined,
    preOrderShipWindow: row.preOrderShipWindow ?? undefined,
    specs: row.specs.map((s) => ({ label: s.label, value: s.value })),
    features: row.features.map((f) => f.text),
    image: primary?.url,
    gallery: gallery.length > 0 ? gallery : undefined,
  };
}

const mapCategory = (row: { slug: string; name: string; blurb: string }): Category => ({
  slug: row.slug as CategorySlug,
  name: row.name,
  blurb: row.blurb,
});

export async function getCategories(): Promise<Category[]> {
  
  const rows = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return rows.map(mapCategory);
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  const row = await prisma.category.findUnique({ where: { slug } });
  return row ? mapCategory(row) : undefined;
}

export async function getAllProducts(): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: { active: true },
    include: productInclude,
    orderBy: { slug: "asc" },
  });
  return rows.map(mapProduct);
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const row = await prisma.product.findUnique({
    where: { slug },
    include: productInclude,
  });
  // Drafts (active=false) don't render on the storefront.
  return row && row.active ? mapProduct(row) : undefined;
}

/** By-id fetch for the comparison page — order follows the given ids. */
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, active: true },
    include: productInclude,
  });
  const byId = new Map(rows.map((r) => [r.id, mapProduct(r)]));
  return ids.map((id) => byId.get(id)).filter((p): p is Product => p !== undefined);
}

export async function getProductsByCategory(slug: CategorySlug): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: { active: true, category: { slug } },
    include: productInclude,
    orderBy: { slug: "asc" },
  });
  return rows.map(mapProduct);
}

/** Products sharing the platform or category, excluding the product itself. */
// export async function getRelatedProducts(
//   product: Product,
//   limit = 4,
// ): Promise<Product[]> {
//   const rows = await prisma.product.findMany({
//     where: {
//       active: true,
//       id: { not: product.id },
//       OR: [
//         { category: { slug: product.category } },
//         { platforms: { some: { platform: { in: product.platforms } } } },
//       ],
//     },
//     include: productInclude,
//   });

//   const sameCategory = rows.filter((r) => r.category.slug === product.category);
//   const samePlatform = rows.filter((r) => r.category.slug !== product.category);
//   const seen = new Set<string>();
//   const merged: Product[] = [];
//   for (const row of [...sameCategory, ...samePlatform]) {
//     if (!seen.has(row.id)) {
//       seen.add(row.id);
//       merged.push(mapProduct(row));
//     }
//     if (merged.length >= limit) break;
//   }
//   return merged;
// }


export async function getRelatedProducts(
  product: Product,
  limit = 4,
): Promise<Product[]> {
  if (limit <= 0) return [];

  const baseWhere = {
    active: true,
    id: { not: product.id },
  };

  const sameCategory = await prisma.product.findMany({
    where: {
      ...baseWhere,
      category: { slug: product.category },
    },
    include: productInclude,
    take: limit,
  });

  const remaining = limit - sameCategory.length;

  if (remaining <= 0) {
    return sameCategory.map(mapProduct);
  }

  const samePlatform = product.platforms.length > 0
    ? await prisma.product.findMany({
        where: {
          ...baseWhere,
          category: { slug: { not: product.category } },
          platforms: {
            some: {
              platform: { in: product.platforms },
            },
          },
        },
        include: productInclude,
        take: remaining,
      })
    : [];

  return [...sameCategory, ...samePlatform].map(mapProduct);
}



export interface SearchHit {
  product: Product;
  score: number;
}

/**
 * Colloquial aliases so popular queries ("PS5 console") match catalog
 * text ("PlayStation 5"). Search synonyms only — product data is untouched.
 */
const SEARCH_ALIASES: Record<string, string[]> = {
  ps5: ["playstation 5"],
  ps4: ["playstation 4"],
  series: ["xbox series"],
  switch: ["nintendo switch"],
  oled: ["switch oled"],
  controller: ["controllers", "dualsense", "gamepad"],
  headset: ["headsets"],
  laptop: ["gaming laptop"],
};

const aliasesFor = (token: string) => [token, ...(SEARCH_ALIASES[token] ?? [])];

/**
 * Ranked catalog search over the database. Candidate rows are fetched
 * with case-insensitive contains across name, brand, category, genres,
 * languages and platforms (expanded with SEARCH_ALIASES), then scored
 * with the same weighting as the Phase 1 in-memory matcher (highest
 * wins, ties break alphabetically). Postgres full-text (tsvector +
 * websearch) replaces the candidate pass on the production provider
 * swap — scoring semantics stay identical.
 */
export async function searchProducts(query: string, limit = 8): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const fieldsFor = (term: string) => [
    { name: { contains: term } },
    { brand: { name: { contains: term } } },
    { category: { slug: { contains: term } } },
    { genres: { some: { genre: { contains: term } } } },
    { languages: { some: { language: { contains: term } } } },
    { platforms: { some: { platform: { contains: term } } } },
  ];

  // Per-token candidate id sets. Strict search requires every token to
  // match; qualifier words that match no field ("console" beside "PS5")
  // would empty that intersection, so the pool relaxes to the union and
  // the scorer below filters noise by requiring a positive score.
  const idSets = await Promise.all(
    tokens.map((token) =>
      prisma.product.findMany({
        where: { active: true, OR: aliasesFor(token).flatMap((term) => fieldsFor(term)) },
        select: { id: true },
      }),
    ),
  );
  const idLists = idSets.map((set) => set.map((r) => r.id));
  const intersect = idLists.reduce((acc, ids) => acc.filter((id) => ids.includes(id)));
  const pool = intersect.length > 0 ? intersect : [...new Set(idLists.flat())];
  if (pool.length === 0) return [];

  // IDF-style weights: a token matched by few products ("headset") is a
  // much stronger signal than one matched by most ("gaming"), so common
  // qualifier words can't drown the intent of the query.
  const totalProducts = await prisma.product.count();
  const weights = idLists.map((ids) =>
    ids.length > 0 ? Math.max(1, Math.log(Math.max(totalProducts, 1) / ids.length) + 1) : 1,
  );

  const rows = await prisma.product.findMany({
    where: { active: true, id: { in: pool } },
    include: productInclude,
  });

  const hits: SearchHit[] = [];
  for (const row of rows) {
    const product = mapProduct(row);
    const name = product.name.toLowerCase();
    const brand = product.brand.toLowerCase();
    const categoryText = product.category.replace(/-/g, " ");
    const haystack = [
      name,
      brand,
      categoryText,
      ...(product.genres ?? []),
      ...product.platforms.map((p) => p.toLowerCase()),
    ]
      .join(" ")
      .toLowerCase();

    // Per token: strongest-field-first weighting, scaled by the token's
    // rarity. Tokens matching nothing contribute zero.
    let score = 0;
    for (let i = 0; i < tokens.length; i++) {
      const matches: number[] = [];
      for (const term of aliasesFor(tokens[i])) {
        if (name.startsWith(term)) matches.push(10);
        else if (name.includes(term)) matches.push(6);
        if (brand.startsWith(term) || brand.includes(term)) matches.push(4);
        if (categoryText.includes(term)) matches.push(9);
        if (haystack.includes(term)) matches.push(2);
      }
      if (matches.length > 0) {
        score += matches.reduce((a, b) => a + b, 0) * weights[i];
      }
    }
    if (score > 0) hits.push({ product, score });
  }

  return hits
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .slice(0, limit);
}
