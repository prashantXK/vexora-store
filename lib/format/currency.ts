const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format a whole-rupee amount as INR. Monetary values are integers
 * (whole rupees) in the sample catalog; the production schema stores paise.
 */
export function formatINR(amount: number, opts?: { decimals?: boolean }): string {
  if (!Number.isFinite(amount)) return "—";
  return opts?.decimals ? inrWithPaise.format(amount) : inr.format(amount);
}

/** Discount percentage between MRP and selling price, rounded to whole numbers. */
export function discountPercent(price: number, mrp: number): number {
  if (mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}
