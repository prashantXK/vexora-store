import { beforeEach, describe, expect, it } from "vitest";

import { useCart, type CartLine } from "@/store/cart";
import { COMPARE_LIMIT, useCompare } from "@/store/compare";

/**
 * Client stores — cart lines are honest snapshots (price is display-only;
 * checkout re-derives everything server-side) and the bundle tag keeps
 * bundle groups separable from loose quantities of the same product.
 */
const line = (over: Partial<CartLine> = {}): Omit<CartLine, "qty"> => ({
  productId: "p1",
  slug: "test-product",
  name: "Test product",
  price: 1000,
  condition: "NEW",
  platform: null,
  image: null,
  maxQty: 5,
  ...over,
});

beforeEach(() => {
  useCart.setState({ lines: [] });
  useCompare.setState({ ids: [] });
});

describe("cart store", () => {
  it("adds, increments and caps at the stock snapshot", () => {
    expect(useCart.getState().add(line(), 2)).toBe("added");
    expect(useCart.getState().add(line())).toBe("increased");
    // maxQty 5: 2 + 1 + ... caps at 5
    for (let i = 0; i < 10; i += 1) useCart.getState().add(line());
    expect(useCart.getState().lines[0]?.qty).toBe(5);
  });

  it("refuses out-of-stock adds", () => {
    expect(useCart.getState().add(line({ maxQty: 0 }))).toBe("out-of-stock");
    expect(useCart.getState().lines).toHaveLength(0);
  });

  it("keeps bundle-tagged and untagged lines of one product separate", () => {
    useCart.getState().add(line());
    useCart.getState().add(line({ bundleId: "b1" }));
    useCart.getState().add(line({ bundleId: "b1" }), 1);
    const lines = useCart.getState().lines;
    expect(lines).toHaveLength(2);
    expect(lines.find((l) => l.bundleId === "b1")?.qty).toBe(2);
    expect(lines.find((l) => l.bundleId === undefined)?.qty).toBe(1);
  });

  it("removes keyed lines — bundle lines need their own key", () => {
    useCart.getState().add(line());
    useCart.getState().add(line({ bundleId: "b1" }));
    useCart.getState().remove("p1");
    expect(useCart.getState().lines).toHaveLength(1); // bundle line survives
    useCart.getState().remove("p1", undefined, "b1");
    expect(useCart.getState().lines).toHaveLength(0);
  });

  it("drops lines when set to zero", () => {
    useCart.getState().add(line());
    useCart.getState().setQty("p1", 0);
    expect(useCart.getState().lines).toHaveLength(0);
  });
});

describe("compare store", () => {
  it("adds up to four products", () => {
    for (let i = 0; i < COMPARE_LIMIT; i += 1) {
      expect(useCompare.getState().add(`p${i}`)).toBe("added");
    }
    expect(useCompare.getState().add("p9")).toBe("full");
    expect(useCompare.getState().ids).toHaveLength(COMPARE_LIMIT);
  });

  it("ignores duplicates", () => {
    useCompare.getState().add("p1");
    expect(useCompare.getState().add("p1")).toBe("exists");
    expect(useCompare.getState().ids).toHaveLength(1);
  });

  it("removes and clears", () => {
    useCompare.getState().add("p1");
    useCompare.getState().add("p2");
    useCompare.getState().remove("p1");
    expect(useCompare.getState().ids).toEqual(["p2"]);
    useCompare.getState().clear();
    expect(useCompare.getState().ids).toHaveLength(0);
  });
});
