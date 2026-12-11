import type { Metadata } from "next";
import Link from "next/link";

import { ProductForm } from "@/components/admin/product-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { requirePermission } from "@/lib/auth/rbac";
import { GENRE_OPTIONS, PLATFORM_OPTIONS } from "@/lib/config/taxonomy";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · New product",
  description: "Create a catalog product.",
};

export default function NewProductPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <NewProductContent />
    </Suspense>
  );
}

async function NewProductContent() {
  await requirePermission("admin:access", "/admin/products/new");

  const [brands, categories] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[13px] text-fg-muted">
          <Link href="/admin/products" className="text-accent hover:underline">
            Products
          </Link>{" "}
          / New
        </p>
        <h2 className="text-display mt-1 text-2xl">New product</h2>
      </div>
      <ProductForm
        brands={brands}
        categories={categories}
        platforms={PLATFORM_OPTIONS}
        genres={GENRE_OPTIONS}
      />
    </div>
  );
}
