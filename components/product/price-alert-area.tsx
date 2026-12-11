import { Bell } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { PriceAlertButton } from "@/components/product/price-alert-button";
import { getSessionUser } from "@/lib/auth/session";
import { getAlertState } from "@/lib/services/alerts";

/**
 * Server wrapper for the price-alert toggle: signed-out visitors get an
 * honest sign-in link, signed-in users get their real subscription state
 * streamed inside Suspense.
 */
export function PriceAlertArea({
  productId,
  productSlug,
  priceRupees,
}: {
  productId: string;
  productSlug: string;
  priceRupees: number;
}) {
  return (
    <Suspense fallback={<div className="h-6 w-48 animate-pulse rounded bg-surface-2" aria-hidden="true" />}>
      <PriceAlertAreaContent
        productId={productId}
        productSlug={productSlug}
        priceRupees={priceRupees}
      />
    </Suspense>
  );
}

async function PriceAlertAreaContent({
  productId,
  productSlug,
  priceRupees,
}: {
  productId: string;
  productSlug: string;
  priceRupees: number;
}) {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(`/p/${productSlug}`)}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted transition-colors hover:text-accent"
      >
        <Bell className="size-3.5" aria-hidden="true" /> Sign in to set a price alert
      </Link>
    );
  }
  const state = await getAlertState(user.id, productId);
  return (
    <PriceAlertButton
      productId={productId}
      priceRupees={priceRupees}
      initialSubscribed={state.subscribed}
      initialTargetRupees={state.targetPaise}
    />
  );
}
