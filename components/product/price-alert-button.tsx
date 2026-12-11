"use client";

import { Bell, BellOff, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { togglePriceAlertAction } from "@/app/actions/community";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Price-drop alert toggle on the product page. The signed-out branch is
 * handled by the server wrapper (price-alert-area) — this client component
 * only renders for signed-in users, so there's no fake subscription state.
 */
export function PriceAlertButton({
  productId,
  priceRupees,
  initialSubscribed,
  initialTargetRupees,
}: {
  productId: string;
  priceRupees: number;
  initialSubscribed: boolean;
  initialTargetRupees: number | null;
}) {
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [activeTarget, setActiveTarget] = useState<number | null>(initialTargetRupees);
  const [targetInput, setTargetInput] = useState(
    initialTargetRupees !== null ? String(initialTargetRupees / 100) : "",
  );
  const [showTarget, setShowTarget] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleToggle() {
    setError(null);
    startTransition(async () => {
      const targetRupees = targetInput.trim().length > 0 ? Number(targetInput) : undefined;
      const res = await togglePriceAlertAction({
        productId,
        targetRupees: subscribed ? undefined : targetRupees,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      setSubscribed(res.subscribed);
      setActiveTarget(res.subscribed && targetRupees ? Math.round(targetRupees * 100) : null);
    });
  }

  if (!subscribed) {
    return (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowTarget((s) => !s)}
          className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-fg-muted transition-colors hover:text-accent"
        >
          <Bell className="size-3.5" aria-hidden="true" /> Alert me when the price drops
        </button>
        {showTarget && (
          <div className="flex items-center gap-2 rounded-md border border-line bg-surface-1 p-2.5">
            <Input
              type="number"
              min={1}
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder={`Target ₹ (current ₹${priceRupees.toLocaleString("en-IN")})`}
              aria-label="Target price in rupees"
              className="h-8 w-44 text-[12px]"
            />
            <Button size="sm" disabled={pending} onClick={handleToggle}>
              {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
              Set alert
            </Button>
          </div>
        )}
        {error && (
          <p className="text-[12px] text-danger" role="alert">
            {error}
          </p>
        )}
        <p className="text-[11px] leading-snug text-fg-subtle">
          In-app notification when the store lowers the price below your
          baseline{targetInput ? " or reaches your target" : ""} — no email is sent in this build.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-success transition-colors hover:text-danger"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Bell className="size-3.5" aria-hidden="true" />
        )}
        Alert active{activeTarget !== null ? ` — target ₹${(activeTarget / 100).toLocaleString("en-IN")}` : " — any drop"}
        {" · "}
        <span className="text-fg-subtle">click to cancel</span>
      </button>
      <p className="inline-flex items-center gap-1 text-[11px] text-fg-subtle">
        <BellOff className="size-3" aria-hidden="true" /> One notification per drop — the baseline follows the price down.
      </p>
    </div>
  );
}
