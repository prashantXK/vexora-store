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

