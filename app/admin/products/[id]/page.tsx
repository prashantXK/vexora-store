import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductForm } from "@/components/admin/product-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { requirePermission } from "@/lib/auth/rbac";
import { GENRE_OPTIONS, PLATFORM_OPTIONS } from "@/lib/config/taxonomy";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Edit product",
  description: "Edit a catalog product.",
};

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <EditProductContent params={params} />
    </Suspense>
  );
}

async function EditProductContent({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("admin:access", "/admin/products");
  const { id } = await params;

  const [product, brands, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        inventory: true,
        images: { orderBy: { sort: "asc" } },
        platforms: { select: { platform: true } },
        genres: { select: { genre: true } },
        preOrder: true,
        variants: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  const defaults = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    brandId: product.brandId,
    categoryId: product.categoryId,
    condition: product.condition,
    priceRupees: (product.pricePaise / 100).toString(),
    mrpRupees: (product.mrpPaise / 100).toString(),
    releaseDate: product.releaseDate,
    shortDescription: product.shortDescription,
    description: product.description,
    stockQty: (product.inventory?.quantity ?? 0).toString(),
    imagesRaw: product.images.map((i) => i.url).join("\n"),
    platformIds: product.platforms.map((p) => p.platform),
    genreIds: product.genres.map((g) => g.genre),
    isActive: product.active,
    isFeatured: product.featured,
    preOrderEnabled: Boolean(product.preOrder),
    preOrderStatus: product.preOrder?.status,
    preOrderShipWindow: product.preOrder?.shipWindow,
    preOrderDepositRupees: product.preOrder?.depositPaise
      ? (product.preOrder.depositPaise / 100).toString()
      : undefined,
    variants: product.variants.map((v) => ({
      id: v.id,
      name: v.name,
      priceRupees: (v.pricePaise / 100).toString(),
      mrpRupees: v.mrpPaise === null ? "" : (v.mrpPaise / 100).toString(),
      active: v.active,
    })),
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[13px] text-fg-muted">
          <Link href="/admin/products" className="text-accent hover:underline">
            Products
          </Link>{" "}
          / {product.name}
        </p>
        <h2 className="text-display mt-1 text-2xl">Edit product</h2>
      </div>
      <ProductForm
        brands={brands}
        categories={categories}
        platforms={PLATFORM_OPTIONS}
        genres={GENRE_OPTIONS}
        defaults={defaults}
      />
    </div>
  );
}
