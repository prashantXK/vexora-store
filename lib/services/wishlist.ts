

import { prisma } from "@/lib/db/prisma";
import type { Product } from "@/types/catalog";

// /** Does this user have the product wishlisted? */
// export async function isWishlisted(userId: string, productId: string): Promise<boolean> {
//   const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
//   if (!wishlist) return false;
//   const item = await prisma.wishlistItem.findUnique({
//     where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
//     select: { id: true },
//   });
//   return item !== null;
// }



/** Does this user have the product wishlisted? */
export async function isWishlisted(
  userId: string,
  productId: string,
): Promise<boolean> {
  const item = await prisma.wishlistItem.findFirst({
    where: {
      productId,
      wishlist: {
        is: { userId },
      },
    },
    select: { id: true },
  });

  return item !== null;
}



/** All wishlist product ids for a user (for client hearts). */
export async function getWishlistProductIds(userId: string): Promise<Set<string>> {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: { items: { select: { productId: true } } },
  });
  return new Set(wishlist?.items.map((i) => i.productId) ?? []);
}

/** Full wishlist rows, newest first, mapped to the catalog domain shape. */
export async function getWishlistProducts(userId: string): Promise<Product[]> {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { addedAt: "desc" },
        include: {
          product: {
            include: {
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
            },
          },
        },
      },
    },
  });
  if (!wishlist) return [];

  return wishlist.items.map(({ product }) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand.name,
    category: product.category.slug as Product["category"],
    platforms: product.platforms.map((p) => p.platform as Product["platforms"][number]),
    price: product.pricePaise / 100,
    mrp: product.mrpPaise / 100,
    condition: product.condition as Product["condition"],
    stock: product.inventory?.quantity ?? 0,
    rating: product.rating,
    reviewCount: product.reviewCount,
    badges: product.badges.map((b) => b.badge as Product["badges"][number]),
    releaseDate: product.releaseDate,
    shortDescription: product.shortDescription,
    description: product.description,
    edition: product.edition ?? undefined,
    genres: product.genres.length > 0 ? product.genres.map((g) => g.genre) : undefined,
    ageRating: product.ageRating ?? undefined,
    languages: product.languages.length > 0 ? product.languages.map((l) => l.language) : undefined,
    multiplayer: product.multiplayer ?? undefined,
    preOrderShipWindow: product.preOrderShipWindow ?? undefined,
    specs: product.specs.map((s) => ({ label: s.label, value: s.value })),
    features: product.features.map((f) => f.text),
    image: product.images.find((img) => img.role === "primary")?.url,
    variants: product.variants.map((v) => ({
      id: v.id,
      name: v.name,
      price: v.pricePaise / 100,
      mrp: v.mrpPaise === null ? null : v.mrpPaise / 100,
    })),
  }));
}
