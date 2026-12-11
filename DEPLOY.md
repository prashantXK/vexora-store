# Deploying Vexora to Vercel

The storefront is a standard Next.js (App Router) project, so Vercel
hosts it with zero code changes. The only real decision is the
**database**, because the local sandbox uses a SQLite file that cannot
persist on Vercel's serverless runtime. Two paths below — Path B is the
one to use if you want the catalog, orders and the admin panel to keep
their data.

## Step 0 — put the code on GitHub

1. Create an empty repository on GitHub (e.g. `vexora-store`).
2. From the project folder (the one containing `package.json`):

```bash
git init
git add .
git commit -m "Vexora storefront"
git branch -M main
git remote add origin https://github.com/<your-username>/vexora-store.git
git push -u origin main
```

Never commit `node_modules/`, `.next/`, `.env` or `data/` — add them to
`.gitignore` first (the zip ships with one).

## Path A — quick demo (SQLite, zero setup)

Fine for *showing* the UI; the database is ephemeral: every deploy
resets it, and serverless instances don't share writes. The catalog
will look empty unless you seed on every deploy, so treat this as a
mock-up of pages, not a working store.

1. Vercel → **Add New → Project** → import the GitHub repo.
2. Framework preset: **Next.js** (auto-detected). Build command
   `next build`, install `npm install` — leave defaults. `prisma
   generate` runs automatically via the `postinstall` script.
3. Environment variables → add:
   - `DATABASE_URL` = `file:../data/custom.db`
   - `NEXT_PUBLIC_SITE_URL` = the final URL (e.g. `https://vexora-store.vercel.app`)
4. **Deploy** → you get a `*.vercel.app` URL.

## Path B — real data (recommended): Neon Postgres, still free

1. Create a free database at [neon.tech](https://neon.tech) and copy the
   connection string (looks like
   `postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require`).
2. In `prisma/schema.prisma` change the datasource provider:

```prisma
datasource db {
  provider = "postgresql"   // was "sqlite"
  url      = env("DATABASE_URL")
}
```

3. Push the schema and seed the remote database **from your machine**
   (Prisma talks to Neon over the network, so this runs the seed once,
   and the data then lives in the cloud):

```bash
npm install
DATABASE_URL="postgresql://…neon.tech/neondb?sslmode=require" npx prisma db push
DATABASE_URL="postgresql://…neon.tech/neondb?sslmode=require" npm run db:seed
```

4. Vercel → import the repo as in Path A, but set
   `DATABASE_URL` to the Neon connection string, plus:
   - `NEXT_PUBLIC_SITE_URL` = your Vercel URL (used by the order
     confirmation email for the logo link)
   - optional `RESEND_API_KEY` + `EMAIL_FROM` (emails, below)
5. **Deploy**. Catalog, cart, checkout, orders, wishlist and the admin
   panel all keep state now.

## Order-confirmation emails (Resend)

Without an email provider the app still *demonstrates* the flow: every
confirmed order writes the rendered receipt to `data/emails/<order-
number>.html` and logs it. To actually deliver mail to the customer's
inbox:

1. Create a free account at [resend.com](https://resend.com) (API Keys →
   create key). 100 emails/day free.
2. Set in Vercel env vars:
   - `RESEND_API_KEY` = `re_...`
   - `EMAIL_FROM` = `Vexora <orders@yourdomain.com>` (until you verify a
     custom domain, use the sandbox sender:
     `Vexora <onboarding@resend.dev>` — Resend then only allows sending
     to your own account's email, which is enough for a demo)
3. Redeploy. On every verified payment the customer now receives the
   branded receipt (logo, line items, totals, ship-to address, ETA).

## After the first deploy

- **Admin panel**: sign in at `/login` with the seeded admin —
  `admin@gamevault.example` / `gv-admin-demo`. **Change this password
  before showing the project publicly** (Admin → Roles & users, or edit
  `prisma/seed.ts` and re-seed).
- **Demo customer** (for showing the account side):
  `aarav.sharma@example.in` / `vault-test-2026`.
- Custom domain: Vercel → Project → Domains → add and follow the DNS
  instructions; then update `NEXT_PUBLIC_SITE_URL`.

## Notes

- The background video (`public/videos/gaming-loop.mp4`, ~1 MB) is part
  of the repo and deploys as a static asset — no extra config.
- Razorpay runs in the labelled sandbox mode; no real payments are
  captured. Wire real keys later via `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`
  env vars when you go live.
