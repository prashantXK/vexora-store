import type { Metadata } from "next";
import { Suspense } from "react";

import { CheckoutFlow } from "@/components/checkout/checkout-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Address, shipping and payment — signature-verified checkout.",
};

export default function CheckoutPage() {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Checkout</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Checkout</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">
          Prices, stock and totals are re-verified against the database before
          payment — nothing on this page is taken from the client.
        </p>
      </header>
      <Suspense fallback={<div className="mt-8 grid gap-4 lg:grid-cols-5"><Skeleton className="h-96 rounded-lg lg:col-span-3" /><Skeleton className="h-64 rounded-lg lg:col-span-2" /></div>}>
        <CheckoutContent />
      </Suspense>
    </div>
  );
}

async function CheckoutContent() {
  const user = await requireUser("/checkout");
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      label: true,
      fullName: true,
      phone: true,
      line1: true,
      line2: true,
      city: true,
      state: true,
      pincode: true,
      isDefault: true,
    },
  });

  return <CheckoutFlow addresses={addresses} />;
}
