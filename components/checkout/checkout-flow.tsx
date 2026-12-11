"use client";

import { AlertCircle, CreditCard, Loader2, Lock, MapPin, Plus, TicketCheck, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

import {
  applyCouponAction,
  confirmPaymentAction,
  getShippingOptionsAction,
  getValidatedCartAction,
  startCheckoutAction,
} from "@/app/actions/checkout";
import { AddressForm } from "@/components/account/address-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMounted } from "@/hooks/use-mounted";
import { formatINR } from "@/lib/format/currency";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import type { CartLine, CouponCheck, ShippingMethodId, ShippingOption, ValidatedLine } from "@/types/checkout";

export interface CheckoutAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

/**
 * Single-page checkout: address → shipping → pay. Every rupee rendered
 * comes from getValidatedCartAction (DB prices); the client cart only
 * supplies product ids and quantities. Sandbox mode completes through
 * the same signature verification path as live Razorpay.
 */
export function CheckoutFlow({ addresses }: { addresses: CheckoutAddress[] }) {
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const clearCart = useCart((s) => s.clear);

  const [validated, setValidated] = useState<ValidatedLine[] | null>(null);
  const [bundleDiscountPaise, setBundleDiscountPaise] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addressId, setAddressId] = useState<string | null>(
    addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null,
  );
  const [showAddressForm, setShowAddressForm] = useState(addresses.length === 0);
  const [method, setMethod] = useState<ShippingMethodId | null>(null);
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<CouponCheck | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponPending, startCouponCheck] = useTransition();
  const [paying, startPaying] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mounted = useMounted();

  const cartLines: CartLine[] = useMemo(
    () => lines.map((l) => ({ productId: l.productId, qty: l.qty, bundleId: l.bundleId ?? null })),
    [lines],
  );

  // Validate the client cart against the DB on mount. All setStates run
  // in the async callback — no synchronous cascades.
  useEffect(() => {
    if (cartLines.length === 0) return;
    let alive = true;
    getValidatedCartAction(cartLines).then((res) => {
      if (!alive) return;
      if ("error" in res) {
        setLoadError(res.error);
      } else {
        setValidated(res.validated);
        setBundleDiscountPaise(res.bundleDiscountPaise);
      }
    });
    return () => {
      alive = false;
    };
  }, [cartLines]);

  // Rate quote once a valid address + lines exist (async callback only).
  useEffect(() => {
    if (!validated || validated.length === 0 || !addressId) return;
    const address = addresses.find((a) => a.id === addressId);
    if (!address) return;
    let alive = true;
    getShippingOptionsAction(address.pincode, cartLines).then((res) => {
      if (!alive) return;
      if ("error" in res) {
        setOptions(null);
        setError(res.error);
        return;
      }
      setOptions(res.options);
      setMethod((m) => m ?? "standard");
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validated, addressId]);

  const subtotalPaise = validated?.reduce((s, l) => s + l.unitPricePaise * l.qty, 0) ?? 0;
  const netSubtotalPaise = subtotalPaise - bundleDiscountPaise;
  const couponDiscountPaise = coupon?.discountPaise ?? 0;
  const shippingPaise = options?.find((o) => o.id === method)?.pricePaise ?? null;
  const totalPaise =
    shippingPaise === null ? null : netSubtotalPaise - couponDiscountPaise + shippingPaise;
  const ready =
    validated !== null && validated.length > 0 && addressId !== null && method !== null && totalPaise !== null;

  // A cart edit re-validates the applied coupon against the new net
  // subtotal; an invalid coupon drops with a clear note instead of
  // silently mispricing the order.
  useEffect(() => {
    if (!coupon) return;
    let alive = true;
    applyCouponAction(coupon.code, cartLines).then((res) => {
      if (!alive) return;
      if ("error" in res) {
        setCoupon(null);
        setCouponError(`Cart changed — ${res.error}`);
      } else {
        setCoupon(res);
        setCouponError(null);
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validated]);

  function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (code.length === 0) return;
    setCouponError(null);
    startCouponCheck(async () => {
      const res = await applyCouponAction(code, cartLines);
      if ("error" in res) {
        setCouponError(res.error);
        return;
      }
      setCoupon(res);
      setCouponInput("");
    });
  }

  function handleRemoveCoupon() {
    setCoupon(null);
    setCouponError(null);
  }

  function handlePaying() {
    setError(null);
    startPaying(async () => {
      if (!ready || !addressId || !method || cartLines.length === 0) return;

      const start = await startCheckoutAction({
        lines: cartLines,
        addressId,
        shippingMethod: method,
        couponCode: coupon?.code,
      });
      if ("error" in start) {
        setError(start.error);
        return;
      }
      const { handle } = start;

      if (handle.mode === "SANDBOX" && handle.sandbox) {
        // Sandbox gateway response was produced server-side; it must pass
        // the same HMAC verification a live Razorpay callback goes through.
        const confirm = await confirmPaymentAction({
          orderId: handle.orderId,
          providerOrderId: handle.providerOrderId,
          providerPaymentId: handle.sandbox.providerPaymentId,
          signature: handle.sandbox.signature,
        });
        if (!confirm.ok) {
          setError(confirm.error ?? "Payment failed.");
          return;
        }
        clearCart();
        router.push(`/orders/${handle.orderId}?paid=1`);
        return;
      }

      // LIVE mode: open the Razorpay sheet, then verify what it returns.
      const res = await loadRazorpayAndPay(handle);
      const confirm = await confirmPaymentAction({
        orderId: handle.orderId,
        providerOrderId: handle.providerOrderId,
        providerPaymentId: res.razorpay_payment_id,
        signature: res.razorpay_signature,
      });
      if (!confirm.ok) {
        setError(confirm.error ?? "Payment failed.");
        return;
      }
      clearCart();
      router.push(`/orders/${handle.orderId}?paid=1`);
    });
  }

  if (mounted && cartLines.length === 0 && (validated === null || validated.length === 0)) {
    return <EmptyCheckout />;
  }

  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-5">
      <div className="flex flex-col gap-4 lg:col-span-3">
        {error && (
          <p className="flex items-center gap-2 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" /> {error}
          </p>
        )}
        {loadError && (
          <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
            {loadError}
          </p>
        )}

        {/* Step 1 — address */}
        <Section
          step={1}
          title="Delivery address"
          icon={<MapPin className="size-4" aria-hidden="true" />}
          subtitle={addressId ? undefined : "Choose where the order ships."}
        >
          <div className="flex flex-col gap-2">
            {addresses.map((a) => (
              <label
                key={a.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-3.5 text-[13px] transition-colors",
                  addressId === a.id
                    ? "border-accent bg-accent/5"
                    : "border-line hover:border-line-strong",
                )}
              >
                <input
                  type="radio"
                  name="checkout-address"
                  className="mt-1 accent-[var(--accent)]"
                  checked={addressId === a.id}
                  onChange={() => setAddressId(a.id)}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-fg">{a.fullName}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
                      {a.label}
                    </span>
                    {a.isDefault && (
                      <span className="rounded-full border border-accent/40 bg-accent/10 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
                        Default
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-fg-muted">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} — {a.pincode}
                  </span>
                  <span className="block text-fg-subtle">{a.phone}</span>
                </span>
              </label>
            ))}
            {!showAddressForm && (
              <button
                type="button"
                onClick={() => setShowAddressForm(true)}
                className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3.5 py-3 text-[13px] font-medium text-fg-muted transition-colors hover:border-accent hover:text-accent"
              >
                <Plus className="size-4" aria-hidden="true" /> Add a new address
              </button>
            )}
            {showAddressForm && (
              <div className="rounded-lg border border-line bg-surface-1 p-4">
                <AddressForm
                  onSaved={() => {
                    setShowAddressForm(false);
                    router.refresh();
                  }}
                />
              </div>
            )}
          </div>
        </Section>

        {/* Step 2 — shipping */}
        <Section
          step={2}
          title="Shipping method"
          icon={<Truck className="size-4" aria-hidden="true" />}
          subtitle={
            addressId
              ? options
                ? undefined
                : "Fetching rates for your PIN…"
              : "Select an address first."
          }
        >
          {options && (
            <div className="flex flex-col gap-2">
              {options.map((o) => (
                <label
                  key={o.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-[13px] transition-colors",
                    method === o.id ? "border-accent bg-accent/5" : "border-line hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    name="checkout-shipping"
                    className="accent-[var(--accent)]"
                    checked={method === o.id}
                    onChange={() => setMethod(o.id as ShippingMethodId)}
                  />
                  <span className="flex-1">
                    <span className="font-medium text-fg">{o.label}</span>
                    <span className="block text-[12px] text-fg-muted">{o.etaText}</span>
                  </span>
                  <span className="text-price text-sm text-fg">
                    {o.pricePaise === 0 ? "Free" : formatINR(o.pricePaise / 100)}
                  </span>
                </label>
              ))}
              <p className="text-[11px] leading-relaxed text-fg-subtle">
                Rates are zone-based estimates from the Shiprocket stub — live
                serviceability and AWB tracking land when API credentials are
                configured.
              </p>
            </div>
          )}
        </Section>

        {/* Step 3 — payment */}
        <Section
          step={3}
          title="Payment"
          icon={<CreditCard className="size-4" aria-hidden="true" />}
          subtitle="Signature-verified before the order is confirmed."
        >
          {/* Coupon — validated server-side against the net subtotal */}
          <div className="mb-4 rounded-md border border-line bg-surface-2/50 p-3.5">
            {coupon ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-success">
                    <TicketCheck className="mr-1 inline size-3.5" aria-hidden="true" />
                    {coupon.code} applied — {formatINR(coupon.discountPaise / 100)} off
                  </p>
                  {coupon.description && (
                    <p className="mt-0.5 truncate text-[11px] text-fg-subtle">{coupon.description}</p>
                  )}
                </div>
                <Button variant="ghost" size="sm" disabled={couponPending} onClick={handleRemoveCoupon}>
                  Remove
                </Button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    aria-label="Coupon code"
                    className="h-9 font-mono text-[13px] uppercase"
                    maxLength={24}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={couponPending || couponInput.trim().length === 0 || validated === null}
                    onClick={handleApplyCoupon}
                  >
                    {couponPending ? "Checking…" : "Apply"}
                  </Button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-fg-subtle">
                  Codes are validated against the net subtotal (after bundle
                  discounts) — limits, expiry and per-account caps are checked
                  server-side.
                </p>
              </>
            )}
            {couponError && (
              <p className="mt-2 text-[12px] text-danger" role="alert">
                {couponError}
              </p>
            )}
          </div>

          <Button
            size="lg"
            className="w-full"
            disabled={!ready || paying}
            onClick={handlePaying}
          >
            {paying ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Processing payment…
              </>
            ) : (
              <>
                <Lock className="size-4" aria-hidden="true" />
                Pay {totalPaise !== null ? formatINR(totalPaise / 100) : ""} securely
              </>
            )}
          </Button>
          <p className="mt-2 text-[11px] leading-relaxed text-fg-subtle">
            Razorpay runs in sandbox mode in this build — a simulated gateway
            response passes through the exact HMAC signature verification used
            in production. No real money moves. Email receipts activate when
            SMTP is configured.
          </p>
        </Section>
      </div>

      {/* Order summary */}
      <aside className="lg:col-span-2">
        <div className="rounded-lg border border-line bg-surface-1 p-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-fg">Order summary</h2>
          {validated === null ? (
            <ul className="mt-4 flex flex-col gap-3">
              {Array.from({ length: Math.min(cartLines.length, 3) }).map((_, i) => (
                <li key={i} className="h-12 animate-pulse rounded-md bg-surface-2" />
              ))}
            </ul>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {validated.map((line) => (
                <li key={line.productId} className="flex gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={line.image ?? "/file.svg"}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-md border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">
                      {line.name}
                      {line.variantName && <span className="text-fg-subtle"> — {line.variantName}</span>}
                    </p>
                    <p className="text-[11px] text-fg-subtle">
                      Qty {line.qty} · {formatINR(line.unitPricePaise / 100)}
                      {line.bundleId && (
                        <span className="ml-1 rounded border border-accent/40 bg-accent/10 px-1 font-mono text-[9px] uppercase tracking-wide text-accent">
                          Bundle
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="text-price text-sm text-fg">
                    {formatINR((line.unitPricePaise * line.qty) / 100)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <dl className="mt-5 border-t border-line pt-4 text-[13px]">
            <div className="flex justify-between py-1">
              <dt className="text-fg-muted">Subtotal</dt>
              <dd className="text-price">{formatINR(subtotalPaise / 100)}</dd>
            </div>
            {bundleDiscountPaise > 0 && (
              <div className="flex justify-between py-1">
                <dt className="text-fg-muted">Bundle discount</dt>
                <dd className="text-price text-success">−{formatINR(bundleDiscountPaise / 100)}</dd>
              </div>
            )}
            {coupon && (
              <div className="flex justify-between py-1">
                <dt className="text-fg-muted">Coupon {coupon.code}</dt>
                <dd className="text-price text-success">−{formatINR(coupon.discountPaise / 100)}</dd>
              </div>
            )}
            <div className="flex justify-between py-1">
              <dt className="text-fg-muted">Shipping</dt>
              <dd className="text-price">
                {shippingPaise === null ? "—" : shippingPaise === 0 ? "Free" : formatINR(shippingPaise / 100)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line py-2 font-semibold">
              <dt className="text-fg">Total</dt>
              <dd className="text-price text-base">
                {totalPaise === null ? "—" : formatINR(totalPaise / 100)}
              </dd>
            </div>
          </dl>
          <p className="mt-1 text-[11px] text-fg-subtle">
            Prices are re-read from the database at payment time — if anything
            changed, the payment stops and asks you to review your cart.
          </p>
        </div>
      </aside>
    </div>
  );
}

function EmptyCheckout() {
  return (
    <div className="mt-8 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-16 text-center">
      <p className="font-display text-lg font-semibold text-fg">Your cart is empty</p>
      <p className="max-w-sm text-[13px] text-fg-muted">
        Add something from the catalog first — checkout prices everything
        server-side before payment.
      </p>
      <Link href="/c/all" className="mt-2 text-sm font-medium text-accent hover:underline">
        Browse all products
      </Link>
    </div>
  );
}

function Section({
  step,
  title,
  subtitle,
  icon,
  children,
}: {
  step: number;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-line bg-surface-1 p-5">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent/15 font-mono text-[12px] font-semibold text-accent">
          {step}
        </span>
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-fg">
          {icon} {title}
        </h2>
      </div>
      {subtitle && <p className="mt-1 pl-10 text-[12px] text-fg-subtle">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_signature: string;
}

/** LIVE-mode helper: loads checkout.js, opens the sheet, returns the handler payload. */
async function loadRazorpayAndPay(handle: {
  providerOrderId: string;
  amountPaise: number;
}): Promise<RazorpayHandlerResponse> {
  const { liveKeyId } = await import("@/lib/payments/razorpay");
  const keyId = liveKeyId();
  if (!keyId) throw new Error("Razorpay keys missing.");

  await new Promise<void>((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay checkout.js"));
    document.body.appendChild(script);
  });

  return new Promise<RazorpayHandlerResponse>((resolve, reject) => {
    const RazorpayCtor = (window as unknown as {
      Razorpay: new (options: Record<string, unknown>) => { open: () => void };
    }).Razorpay;
    const rzp = new RazorpayCtor({
      key: keyId,
      order_id: handle.providerOrderId,
      amount: handle.amountPaise,
      currency: "INR",
      handler: resolve,
      modal: { ondismiss: () => reject(new Error("Payment cancelled.")) },
    });
    rzp.open();
  });
}
