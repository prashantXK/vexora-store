# Security review — Phase 8 hardening

Status as of Phase 8. This file is an honest record: what the platform
enforces, how, and what it deliberately does **not** claim.

## Enforced

| Surface | Control | Where |
|---|---|---|
| Sessions | 256-bit random token, `httpOnly`, `SameSite=Lax`, `Secure` in production; server-side `Session` rows with expiry + purge; logout destroys the row | `lib/auth/session.ts` |
| Passwords | bcrypt (cost 10+), min length 8, no plaintext anywhere; generic "Invalid email or password." — no account enumeration | `lib/auth/password.ts`, `app/actions/auth.ts` |
| Brute force | Sliding-window throttle: login 10/5 min per IP, register 3/10 min per IP | `lib/security/rate-limit.ts` |
| RBAC | Every admin server action re-asserts `admin:access` via `assertPermission` — the `/admin` layout guard alone is never trusted; pages use `requirePermission` | `lib/auth/rbac.ts`, every action in `app/actions/admin.ts` |
| Ownership | Buyers confirm only their own orders; addresses, wishlist, cart, notifications and reviews are all user-scoped queries | `lib/services/orders.ts`, actions |
| Money | The client never supplies a trusted price: cart lines are product-id + qty (+ bundle tag) only; totals, bundle discounts, coupons, shipping re-derive from the DB at every step, and payment amount equals the DB total | `lib/services/orders.ts`, `lib/services/coupons.ts` |
| Input validation | zod schemas on every server action boundary; unknown fields stripped; uploads-free catalog (URL whitelist regex for product images) | actions + schemas |
| CSRF | Next.js Server Actions reject non-same-origin POSTs (action id + origin check); sessions are `SameSite=Lax` so cross-site top-level navigation can't mutate state | framework + cookie flags |
| Headers | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (no camera/mic/geo/payment/usb) | `next.config.ts` |
| Audit trail | Append-only `AuditLog` row per admin mutation (actor, action, entity, detail snapshot); no edit/delete surface; survives user deletion (`Restrict` FK) | `lib/services/audit.ts`, `/admin/audit` |
| Review integrity | No seeded or auto-generated reviews; verified-purchase badge computed from PAID orders; moderation gate before publication | `lib/services/reviews.ts` |
| Secrets | `.env` is gitignored; the demo admin credentials are labelled sample data and documented as rotate-before-deploy | README, `.gitignore` |

## Known gaps (stated, not hidden)

1. **Rate limiting is per-instance** (in-memory Map). Multi-node deployments
   must front it with Redis/memcached behind the same `rateLimit` signature.
2. **No strict CSP** — Next.js' inline runtime and Server Action POSTs need a
   nonce pipeline (middleware + report-only rollout) before a strict
   `script-src` policy is safe. Next on the roadmap, not silently absent.
3. **Payments are sandbox** — signature verification is real HMAC-SHA256, but
   no live Razorpay keys are configured; refunds are labelled stubs.
4. **No email** — notifications and "verified" flows are in-app only; SMTP is
   not configured in this environment and nothing pretends to send mail.
5. **No 2FA / re-auth for sensitive admin actions** — RBAC + audit is the
   boundary; hardware-key or TOTP re-challenge is a future addition.
6. **Single-node SQLite dev database** — production swaps to Postgres with
   migrations; row-level locking characteristics should be re-tested then.

## Verification performed (Phase 8 QA)

- Unauthenticated request to `/admin/*` → redirect to login; action call
  without session → permission error (server actions re-assert).
- Register throttle: 4th sign-up attempt from one IP within 10 min is blocked.
- Login throttle: 11th attempt within 5 min is blocked with a retry window.
- Order confirm without ownership → rejected.
- Response headers present on `/` (spot-checked via curl).
- Audit rows written for product save, order transition, stock adjust,
  coupon/bundle save+toggle, review moderation (spot-checked in `/admin/audit`).
