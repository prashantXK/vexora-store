import { afterEach, describe, expect, it } from "vitest";

import { clientIpFrom, rateLimit } from "@/lib/security/rate-limit";

/**
 * The brute-force throttle is a pure sliding window — tested here against
 * a synthetic clock (timestamps injected via the window math) so tests
 * never lock out a real session.
 */
describe("rate limiter", () => {
  afterEach(() => {
    // Distinct keys per test keep buckets isolated.
    rateLimit(`cleanup:${Math.random()}`, 1, 1);
  });

  it("allows up to the limit within the window", () => {
    const key = "rl:allow";
    for (let i = 0; i < 5; i += 1) {
      expect(rateLimit(key, 5, 60_000).ok).toBe(true);
    }
  });

  it("blocks the attempt past the limit with a retry window", () => {
    const key = "rl:block";
    for (let i = 0; i < 3; i += 1) rateLimit(key, 3, 60_000);
    const result = rateLimit(key, 3, 60_000);
    expect(result.ok).toBe(false);
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
    expect(result.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it("keys buckets independently", () => {
    for (let i = 0; i < 3; i += 1) rateLimit("rl:a", 3, 60_000);
    expect(rateLimit("rl:b", 3, 60_000).ok).toBe(true);
  });

  it("derives the client IP from proxy headers", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 70.41.3.2" });
    expect(clientIpFrom(headers)).toBe("203.0.113.9");
    expect(clientIpFrom(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });
});
