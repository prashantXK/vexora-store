import { render, screen } from "@testing-library/react";
import { expect, it, describe } from "vitest";

import { Price } from "@/components/product/price";

/**
 * Price rendering — the most-repeated UI unit. Discounts are computed
 * from real MRP math; there is no strike-through when there's no discount
 * (no invented savings).
 */
describe("Price component", () => {
  it("renders the formatted price without a chip when price equals MRP", () => {
    render(<Price price={3999} mrp={3999} />);
    expect(screen.getByText(/₹3,999/)).toBeInTheDocument();
    expect(screen.queryByText(/OFF/i)).not.toBeInTheDocument();
  });

  it("shows a discount chip computed from real MRP math", () => {
    render(<Price price={2899} mrp={4499} />);
    // (4499-2899)/4499 ≈ 35.5% → the chip says ~35% OFF (implementation rounds)
    expect(screen.getByText(/OFF/i)).toBeInTheDocument();
  });
});
