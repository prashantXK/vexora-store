/**
 * In-memory sliding-window rate limiter (Phase 8 hardening). Honest
 * scope: it protects this single instance — a multi-node deployment
 * swaps the Map for Redis/memcached behind the same signature, and the
 * SECURITY.md says so. Buckets prune themselves on access; no timers.
 */

const buckets = new Map<string, number[]>();

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the next attempt is allowed (present when blocked). */
  retryAfterSeconds?: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const hits = (buckets.get(key) ?? []).filter((t) => t > windowStart);

  if (hits.length >= limit) {
    const retryAfterMs = hits[0] + windowMs - now;
    buckets.set(key, hits);
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  hits.push(now);
  buckets.set(key, hits);

  // Opportunistic GC: while we're here, drop empty buckets that share the
  // first segment (action prefix) — keeps the map bounded under scanning.
  if (buckets.size > 5_000) {
    for (const [k, v] of buckets) {
      if (v.every((t) => t <= windowStart)) buckets.delete(k);
    }
  }
  return { ok: true };
}

/** Client IP from proxy headers (Cloudflare/Nginx style), best-effort. */
export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}
