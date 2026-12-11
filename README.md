# Vexora

**Enter the World of Gaming.** — a premium, India-focused gaming e-commerce platform:
consoles (PlayStation · Xbox · Nintendo), original physical game discs, gaming PCs,
peripherals and collectibles. Dark-first visual identity, light/dark/system theming,
a restrained RGB lighting system, and a phased path to the full commerce platform.

> **Status: Phase 10 (Storefront polish) complete — the full roadmap, the deferred
> models (variants, returns, refunds) and the Phase 10 polish pass have shipped:**
> 245 products across all 12 categories (~20 each), auto-rotating carousels,
> lighter hover lighting, branded invoices.
> Storefront identity, navigation, search and cart over a Prisma catalog
> database — bcrypt auth with httpOnly sessions, RBAC roles, profiles, a
> persisted wishlist, signature-verified sandbox checkout with orders and
> invoices, a permission-guarded admin dashboard (products, orders,
> inventory, marketing, bundles, reviews, appearance, roles, audit trail),
> product comparison, bundles, moderated reviews, coupons and price
> alerts — plus the Phase 8 hardening pass: rate-limited auth, security
> headers, an append-only audit log, Vitest + Playwright suites, SEO
> surfaces and a Docker deployment path (see SECURITY.md).

---

## Quick start

```bash
# requirements: Node.js 20+ (built and tested on Node 24)
npm install

# environment
cp .env.example .env.local   # fill values as phases land; DATABASE_URL comes from .env (created by prisma init)

# database (already pushed & seeded for development)
npm run db:push              # sync prisma/schema.prisma to the SQLite dev database
npm run db:seed              # load the labelled sample dataset (idempotent)

# development (http://localhost:3000)
npm run dev

# quality gates
npm run lint          # ESLint (React 19 rules)
npx tsc --noEmit      # strict TypeScript
npm test              # Vitest unit + component suite
npm run test:e2e      # Playwright critical flows (needs the dev server or runs its own)

# production build
npm run build && npm start
```

The catalog runs on a typed sample dataset (`lib/seed/catalog.ts`) that is
loaded into the database by `npm run db:seed` and clearly marked `SAMPLE DATA`.

---

## What is live in Phase 1

| Area | Details |
|---|---|
| Design system | Token-driven light/dark palettes, 3-font typographic hierarchy, RGB lighting engine with `off / subtle / normal` intensity, skeletons, focus rings |
| Theming | Light / Dark / System via `next-themes`; persisted, no-flash, single system — components never duplicate theme logic |
| Navigation | Announcement bar, sticky header with category rail, mobile drawer, footer with honest link surface |
| Search | ⌘K dialog: debounced ranked matching, recent + popular searches, keyboard-first flow; `/search` results page |
| Catalog slice | Category pages (`/c/[slug]`) with URL-backed condition/platform filters + sorting; product pages (`/p/[slug]`) with specs, game details, compatibility, pincode ETA checker, related products |
| Cart | Persisted store (Zustand), drawer with quantity steppers, stock-capped quantities, free-shipping progress, honest disabled checkout |
| Honesty rules | No fabricated ratings/reviews, no dead links, no fake buttons, checkout disabled until Razorpay verification lands (Phase 5) |

## What is live in Phase 2

| Area | Details |
|---|---|
| Campaign engine | Config-driven seasonal windows (`lib/config/campaigns.ts`), explicit IST instants, resolved client-side with minute re-checks; evergreen fallback when no window is live |
| Hero commerce | Campaign chip with live countdown, campaign-aware hero CTAs, spotlight quick add-to-cart (same stock-capped cart rules) |
| RGB merchandising | Seasonal re-skin of the decorative rgb trio via `html[data-campaign]` (brand accent untouched), `rgb-edge` deal cards, computed % off chips, deals-band countdown |
| Homepage sections | Gift picks under ₹5,000 (live filter on real selling prices), campaign banner crossfade with zero layout shift, campaign announcement leading the bar rotation |
| Honesty rules | Countdowns derive from config windows, discounts from real MRP math, the gift shelf from real catalog prices — nothing invented |

Product photography ships with the sample catalog: a generated photo map
(`lib/seed/images.ts`) seeds the asset records; hero media stays local until
the CDN swap.

## What is live in Phase 9 (commerce completion)

| Area | Details |
|---|---|
| Returns | Post-delivery return lifecycle (`ReturnRequest`+`ReturnItem`): per-item quantities, one open return per order, 30-day window from placement; customer requests from the order page (`/orders/[id]`) and can cancel before approval; admin queue at `/admin/returns` with status filter |
| Refunds | `Refund` rows recorded against the original payment (labelled `RECORDED_STUB` until live Razorpay refund credentials land); payment status follows the cumulative refunds (`PARTIALLY_REFUNDED` → `REFUNDED`); refundable balance is capped by paid − refunded, exhaustively unit-tested |
| Restock | Marking goods received increments inventory inside the transition and writes a `StockMovement` with reason `RETURN` — the ledger stays the truth |
| Variants | `ProductVariant` editions (e.g. Deluxe, Steelbook) with their own price/MRP; product page edition picker with live price; cart lines are keyed by (product, edition, bundle); checkout re-derives the edition price from the DB — bundle groups ship standard editions only; stock stays at product level (an edition shares the shelf) |
| Admin | Editions editor in the product form (add/edit/remove; removals referenced by past orders deactivate instead of delete); `/admin/audit` records return.* transitions and product updates with variant counts |
| Seed | Spider-Man 2 carries Deluxe + Steelbook editions; a DELIVERED demo order (`GV-20260903-DEMO1`, ₹4,499, placed 6 days ago) makes the return flow demonstrable on a fresh database |

## What is live in Phase 4

| Area | Details |
|---|---|
| Auth | Register + sign-in (`/register`, `/login`) with zod validation; passwords bcrypt-hashed (cost 10), plaintext never stored or logged; generic sign-in error (no account enumeration) |
| Sessions | Random 256-bit token in an **httpOnly, SameSite=Lax** cookie; the DB stores only its SHA-256 — leaking the sessions table cannot be replayed; 30-day expiry with purge-on-sign-in; per-request memoized lookup |
| RBAC | `Role` → `Permission` rows seeded (`CUSTOMER`: account/wishlist/order-create; `ADMIN`: + `admin:access`); `requireUser` guard + `hasPermission` helper — the admin dashboard (Phase 6) reads the same rows |
| Profiles | `/account`: identity card (role, member since), editable name + validated Indian mobile; email is fixed |
| Addresses | `/account/addresses`: add / edit (`?edit=<id>`), delete, set-default (transactional swap), India PIN + mobile validation; first address becomes default automatically |
| Wishlist | `/wishlist` with live prices and add-to-cart; hearts on product cards and the purchase box; server-seeded state, optimistic toggles; signed-out visitors are routed to `/login?next=<here>` — never fake success |
| Honesty rules | No email-verification theatre (the preview note says accounts are local), demo admin credentials labelled sample + rotate warning, no fabricated order history |

**Demo accounts (labelled sample data — rotate before any real deployment):**
- Admin: `admin@gamevault.example` · `gv-admin-demo` (full `/admin` dashboard access)
- Customer: `aarav.sharma@example.in` · `vault-test-2026` (own wishlist, addresses, orders)

## What is live in Phase 7 (community & promotions)

| Area | Details |
|---|---|
| Comparison | Persisted compare set (Zustand, max 4) via card/product-page toggles; `/compare?ids=` table with union specs, price, stock, rating — shareable URL, server-priced |
| Bundles | Operator-curated product groups (`Bundle`+`BundleItem`) with 0–30% off the *sum of member prices* — recomputed live from the catalog; `/bundles` + `/bundles/[slug]` with per-item stock; "Add all" tags cart lines with the bundle id; checkout re-derives the group math server-side and refuses mismatched carts; admin CRUD under `/admin/bundles` |
| Reviews | One review per user per product, zod-validated; verified-purchase flag computed from PAID orders; every write enters moderation (`PENDING → APPROVED/HIDDEN`); product aggregate (rating, reviewCount) recomputed from approved rows only — nothing is ever seeded or auto-published; admin moderation under `/admin/reviews` |
| Coupons | `Coupon` (PERCENT/FLAT, min subtotal, cap, expiry, global + per-account limits) validated server-side at checkout against the **net subtotal after bundle discounts**; usage rows recorded only on verified payment; admin CRUD + usage counts in Marketing; sample codes labelled SAMPLE DATA |
| Price alerts | One alert per user per product with optional target; admin price drops fire one in-app notification per eligible alert (baseline advances — one notify per drop; target-hit retires the alert); header bell with unread badge + mark-read; in-app only, honestly labelled (no SMTP) |
| Money math | Orders snapshot `bundleDiscountPaise`, `couponCode` + `couponDiscountPaise`; totals = subtotal − bundle − coupon + shipping, every rupee re-derived server-side (a zod-stripping bug that split display from charge was caught in QA and fixed at the schema) |
| Honesty rules | Empty reviews say nobody has reviewed yet; empty bundles say none exist; notifications say in-app only; coupons sample-labelled; checkout still refuses to trust client prices |

## What is live in Phase 8 (hardening)

| Area | Details |
|---|---|
| Audit trail | Append-only `AuditLog` — every admin mutation (product save/toggle, order transitions, shipments, stock, banners, appearance, roles, coupons, bundles, review moderation) records actor + action + compact detail; `/admin/audit` viewer with entity filter; no edit/delete surface by design |
| Rate limiting | Sliding-window throttle on the auth actions (login 10/5 min per IP, register 3/10 min); in-memory and honestly labelled per-instance — multi-node swaps the Map for Redis behind the same signature |
| Security headers | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` on every route (`next.config.ts`) |
| Security review | Full pass documented in `SECURITY.md` — enforced controls table (sessions, RBAC re-assertion, ownership, money re-derivation, zod boundaries, CSRF posture, audit) plus six stated gaps (per-instance limiter, strict CSP pending, sandbox payments, no email, no 2FA, SQLite dev storage) |
| Test suites | Vitest + RTL: 32 unit/component tests over the money math (coupons, bundle pricing), shipping zones, review aggregates, safe-redirect parsing, both client stores and the Price UI; Playwright: 10 E2E tests over critical flows (home, product + cart badge, bundle pricing, compare empty state, robots/sitemap, security headers, sign-in, non-enumerating auth errors, admin + orders guards). `npm test`, `npm run test:e2e` |
| SEO | `app/sitemap.ts` (catalog + categories + products + live bundles), `app/robots.ts` (admin/account/checkout/orders genuinely disallowed), canonical URLs on product/bundle pages, JSON-LD `Product` schema from DB truth — aggregateRating only when approved reviews exist |
| Accessibility | Skip-to-content link as first tab stop; `aria-current="page"` on the storefront category rail and admin nav; verified `prefers-reduced-motion` handling (globals + Reveal); label audit on forms (zod errors surface as field-level text) |
| Deployment | Multi-stage `Dockerfile` (node:24-alpine, non-root user, SQLite data dir mounted) + `.dockerignore`; production build verified via `npm start` smoke test (all routes 200, headers present, robots/sitemap served) |

## What is live in Phase 6 (admin)

| Area | Details |
|---|---|
| Guard | `/admin` requires the `admin:access` permission server-side (`requirePermission` on every surface, `assertPermission` inside every action); customers land on `/restricted` (403 semantics) |
| Dashboard | KPIs computed from real rows — confirmed revenue, units sold, pending payments, low-stock count — plus recent orders and low-stock watchlists |
| Products | Searchable list, create/edit with full catalog joins (platforms/genres as data strings), images, inventory, pre-order window, draft/active toggle — `Product.active` filters every storefront read, writes revalidate the catalog cache |
| Orders | Status-filtered list + detail; transitions enforce rules (PAID→SHIPPED with optional AWB, SHIPPED→DELIVERED, PAID→CANCELLED restocks + REFUND_PENDING stub, PENDING→CANCELLED) |
| Inventory | Guarded ±adjustments (zero floor) with RESTOCK/CORRECTION/DAMAGE reasons — every change writes a StockMovement, ledger shown |
| Marketing | Announcement banners (message, href, tone, priority) drive the storefront strip live via the `config` cache tag |
| Appearance | Accent presets saved to SiteConfig, applied by the root layout as CSS variables — the whole storefront re-skins instantly |
| Roles | Permission matrix (roles × permissions, read-only this phase) + user role assignment with self-demotion blocked |

## What is live in Phase 5

| Area | Details |
|---|---|
| Checkout | `/checkout` (sign-in gated): address book selection, PIN-based shipping rates, server-validated order summary — every rupee is re-read from the database, client prices ignored |
| Payments | Razorpay dual-mode: with `RAZORPAY_KEY_ID/SECRET` set, provider orders are created via the REST API and checkout.js handles the sheet; without keys the sandbox runs a simulated gateway response through the **same HMAC-SHA256 `order\|payment` signature verification** — one verify path, no fake success |
| Atomic inventory | On signature verification, one transaction marks the payment PAID, decrements `Inventory` with a `quantity >= qty` guard, writes `SALE` `StockMovement` rows, creates the `Shipment`, and clears the server cart — any conflict rolls the payment back to FAILED |
| Orders | `/orders` list + `/orders/[id]` detail: status timeline, item price snapshots, payment block (mode, ids, signature verified), shipment block |
| Invoices | `/orders/[id]/invoice` — printable sheet (print CSS strips the store chrome), pro-forma with GSTIN pending registration, amount math in paise |
| Shipping | Shiprocket stand-in: deterministic PIN-zone rates + free-shipping threshold (`lib/services/shipping.ts`); swap-in point for live serviceability/AWB — labelled in the UI |
| Honesty rules | Sandbox payments say "no real money moves", shipping says "stub", invoices say "pro-forma", no email receipts (SMTP not configured) — nothing pretends

## What is live in Phase 3

| Area | Details |
|---|---|
| Prisma catalog | Postgres-portable schema (no enums/scalar-lists — portable to SQLite today and PostgreSQL tomorrow), paise-denominated Int money, relation tables for platforms/genres/languages/specs/features/badges |
| Database | SQLite in the sandbox (`prisma/dev.db`); provider swap to PostgreSQL documented below. Category, Brand, Product, ProductImage, Inventory, StockMovement, PreOrder |
| Service boundary | `lib/services/catalog.ts` rewritten as async Prisma queries — same domain types (`types/catalog.ts` unchanged), file-level `"use cache"` with `cacheTag("catalog")` for one-call revalidation from later phases |
| Asset pipeline | Every photograph is a `ProductImage` record (url, alt, sort, role); components read `product.image`/`gallery` from the database — moving to Cloudinary URLs is a data update, not a code change |
| Inventory | Stock lives in `Inventory` beside the product with a low-stock threshold; the opening balance is an `INITIAL` `StockMovement` row (atomic decrements arrive with checkout in Phase 5) |
| Search | ⌘K dialog and `/search` both hit the database through `GET /api/search` — ranked matching (name > brand > category/genre/platform) with identical scoring semantics to Phase 1; Postgres full-text swaps in at the provider migration |
| Pre-orders data | `PreOrder` model (window, ship window, optional deposit) ready for merchant SKUs and Phase 5 checkout validation — no pre-order SKUs exist in the sample dataset, so none are shown |
| Honesty rules | Ratings still `null`/0 (never seeded), inventory from real rows, discounts from real MRP math, nothing invented |

---

## Architecture (Phase 0 decisions)

### Stack

- **Next.js 16 (App Router) + React 19 + TypeScript strict**, Turbopack dev, Cache Components
- **Tailwind CSS v4** — every color is a CSS variable; zero hardcoded hex in components
- **Radix UI primitives** (dialog, dropdown, separator, slot, tooltip) + **Lucide** icons
- **Motion (Framer Motion v12)** for scroll reveals; CSS keyframes for ambient/micro motion.
  GSAP is deliberately deferred — one animation system until a genuine timeline need appears
- **Zustand + persist** for the client cart; checkout re-validates the submitted lines against DB price/stock before any money moves (client prices are never trusted)
- **Prisma** — schema written Postgres-portable; sandbox dev runs SQLite (provider swap
  documented below). PostgreSQL is the production target per the platform brief.

### Data flow

```
lib/services/catalog.ts   ← the ONLY catalog access point for UI
        ├── Phase 1: lib/seed/catalog.ts   (typed sample data)
        └── Phase 3: Prisma queries        (same signatures, type-compatible)

store/cart.ts             ← client cart state (persisted); Phase 5 migrates
                            server-side with atomic stock decrement + transactions
```

### Folder structure

```
app/
  page.tsx              # foundation home (brand + design system + roadmap)
  c/[slug]/page.tsx     # category listing (URL-state filters, Suspense shell)
  p/[slug]/page.tsx     # product detail
  search/page.tsx       # search results
  compare/page.tsx      # side-by-side comparison (?ids=, up to four)
  bundles/              # bundle list + detail (server-priced groups)
  api/search/route.ts   # ranked catalog search for client surfaces
  login/ · register/    # auth pages (server actions + zod)
  account/              # profile + address book (session-guarded)
  wishlist/             # saved products (session-guarded)
  checkout/             # address → shipping → coupon → pay (signature-verified)
  orders/               # order history, detail, printable invoice
  admin/                # guarded dashboard: products, orders, inventory,
                        # marketing (banners + coupons), bundles, reviews,
                        # appearance, roles
  restricted/           # 403-equivalent for permission denials
  layout.tsx            # fonts, providers, accent config, notifications bell
  not-found.tsx         # branded 404
prisma/
  schema.prisma         # Postgres-portable catalog + auth schema
  seed.ts               # loads lib/seed/catalog.ts + RBAC + demo admin (idempotent)
components/
  ui/                   # button, badge, input, sheet, dropdown, skeleton…
  layout/               # header, footer, announcement, mobile nav
  product/              # card, grid, cover tile, price, purchase box, pincode
  theme/                # provider + toggle
  rgb/                  # ambient glow
  motion/               # reveal (reduced-motion aware)
lib/
  config/site.ts        # brand strings, nav, thresholds
  auth/                 # password.ts, session.ts (hashed tokens), rbac.ts
  db/prisma.ts          # Prisma client singleton
  format/currency.ts    # INR formatting, discount math
  services/catalog.ts   # catalog service boundary (Prisma, cached)
  services/wishlist.ts  # wishlist reads (actions own writes)
  services/orders.ts    # checkout validation, bundle-group pricing, atomic finalize
  services/shipping.ts  # Shiprocket stand-in (PIN-zone rates)
  services/config.ts    # cached site config (banners, accent preset)
  services/coupons.ts   # coupon validation + discount math (server-only)
  services/bundles.ts   # bundle display math (sum − discount%, live prices)
  services/reviews.ts   # approved-review reads, verified purchases, aggregates
  services/alerts.ts    # price alerts → one notification per drop
  services/notifications.ts # in-app notification reads + mark-read
  payments/razorpay.ts  # dual-mode Razorpay (live API / sandbox HMAC)
app/actions/            # server actions: auth, account, wishlist, checkout,
                        # community (reviews/alerts/notifications), admin
  seed/catalog.ts       # SAMPLE DATA (development only)
  utils.ts
store/cart.ts           # client cart lines (bundle-taggable)
store/compare.ts        # compare set (max 4, persisted)
hooks/use-mounted.ts
types/catalog.ts        # domain types mirroring future Prisma models
```

### Catalog & accounts database (Phase 3 + 4, live on SQLite — PostgreSQL target)

`Category, Brand, Product, ProductBadge, ProductPlatform, ProductGenre,
ProductLanguage, ProductSpec, ProductFeature, ProductImage, Inventory,
StockMovement, PreOrder, User, UserProfile, Address, Role, Permission,
RolePermission, Session, Wishlist, WishlistItem, Cart, CartItem, Order,
OrderItem, Payment, Shipment, Banner, SiteConfig, Review, Coupon,
CouponUsage, Bundle, BundleItem, PriceAlert, Notification, AuditLog, ProductVariant, ReturnRequest, ReturnItem, Refund` — paise-denominated
money, `Restrict` FKs for catalog entities and financial records (orders
survive user deletion), `Cascade` for owned rows. The remaining models
(none — the Phase 9 completion pass shipped the last deferred models);
card data is never stored — Razorpay handles tokenization with server-side
signature verification.

### Swapping SQLite → PostgreSQL (Phase 3)

1. Set `DATABASE_URL` to the Postgres connection string
2. In `prisma/schema.prisma`: `provider = "postgresql"`
3. `npx prisma migrate dev --name init`

---

## Development phases

| Phase | Scope | Status |
|---|---|---|
| 0 | Discovery, environment audit, architecture | Done |
| 1 | Foundation: tokens, theming, brand, nav, UI kit, catalog slice | **Done** |
| 2 | Visual storefront: hero commerce, RGB merchandising, seasonal campaign engine (config-driven, Christmas first), homepage sections | **Done** |
| 3 | PostgreSQL + Prisma catalog, filters, full search, image pipeline, pre-orders data | **Done** (SQLite in sandbox, Postgres-portable) |
| 4 | Auth (bcrypt + httpOnly sessions, RBAC), profiles, addresses, wishlist | **Done** |
| 5 | Checkout, Razorpay test-mode + server verification, orders, Shiprocket shipping, invoices | **Done** (sandbox payments, labelled Shiprocket stub) |
| 6 | Admin dashboard: products, orders, inventory, marketing, appearance studio, roles | **Done** (permission-guarded, banner + accent config live) |
| 7 | Comparison, bundles, reviews, coupons & price alerts | **Done** (moderation-gated reviews, server-priced bundles + coupons, in-app price alerts) |
| 8 | Hardening: audit trail, rate limiting, security headers, Vitest/RTL + Playwright suites, SEO, accessibility, Docker deployment | **Done** (see SECURITY.md for the enforced-controls review) |
| 9 | Commerce completion: return requests, refunds, product variants | **Done** (refunds recorded as labelled stubs until live Razorpay refund credentials) |
| 10 | Storefront polish: catalog expanded to ~20 products per category (245 SKUs with photography), homepage carousels (arrows + slow auto-drift), lighter card hover lighting, cart drawer auto-closes on navigation, search-dialog focus ring inset, Vexora logo on invoices | **Done** |

Each phase completes with its own verification pass before the next begins.

---

## Design system reference

- **Palette** — near-black canvas `#0B0C10`, graphite surfaces, electric violet
  `#8B7CFF`, cyan `#3FD9E8`, electric blue `#5B8CFF`; light mode uses warm white
  with deepened accents for AA contrast
- **Typography** — Space Grotesk (display) · Inter (UI/body) · JetBrains Mono
  (prices, specs, eyebrows)
- **Brand cursor** — gamepad cursor (theme-aware ink, accent variant on interactive
  elements, PNG fallback, native text caret kept on inputs)
- **Holiday layer** — canvas snowfall + festive hero pill + announcement copy,
  active Nov 20 – Jan 7 (see `lib/holiday-window.ts`); skips under reduced motion
  and the calm (RGB off) appearance setting. Light is the default theme.
- **Snowfall v2** — pre-rendered six-arm dendrite crystal sprites (not dots),
  three depth layers, per-flake rotation and sway; theme-aware ink; excluded
  from print output.
- **RGB gaming aura** — slow conic ring of the three brand hues behind the
  hero (`components/rgb/ambient-glow.tsx`), intensity follows the appearance
  setting, frozen under reduced motion.
- **Order history** — "Your orders" entry in the account menu leads to /orders
  (statuses, item previews, totals, invoice links).
- **Invoice, holiday edition** — santa hat on the logo, candy-stripe top
  border, festive footer; print CSS is scoped to `.site-chrome` so the sheet's
  own header (logo + order number) survives PDF export and no snow prints.
- **Menu polish** — menu items carry the accent gamepad cursor and a fully
  visible inset focus ring (no more cropped highlight corners).
- **Catalog imagery audit** — every extended-catalog product now shows a photo
  of its own type: 140+ explicit reassignments (`lib/seed/extended-image-map.ts`),
  23 AI-generated studio shots and 21 real per-game box arts; new
  **Gaming Chairs** category with 5 SKUs (250 products total).
- **RGB system** — `html[data-rgb="off|subtle|normal"]` drives `--rgb-*` alpha tokens;
  hover-driven edges (`.rgb-edge`), gradient headline accents (`.rgb-text`), ambient
  washes (`.ambient-glow`); all disabled under `prefers-reduced-motion`
- **Motion** — CSS transitions for micro-interactions, Motion for reveals, everything
  respects reduced-motion; no autoplaying media anywhere

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server on :3000 |
| `npm run build` / `npm start` | Production build & serve |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
| `npm run db:generate` | Generate the Prisma Client |
| `npm run db:push` | Sync the schema to the SQLite dev database |
| `npm run db:seed` | Load the sample dataset (idempotent) |
| `npm test` | Vitest unit + component suite (32 tests) |
| `npm run test:e2e` | Playwright critical-flow suite (10 tests, dev server) |

## License & content notice

Code is project-private. Product names and platform brands belong to their
respective owners; catalog entries are **sample data for development** with
approximate India pricing and must be replaced by verified merchant data before launch.
