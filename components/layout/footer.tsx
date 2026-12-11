import { WinterScene } from "@/components/brand/winter-scene";
import { Logo } from "@/components/brand/logo";
import Link from "next/link";

import { isHolidayWindow } from "@/lib/holiday-window";
import { primaryNav, secondaryNav, site } from "@/lib/config/site";

/** Festive flag — the footer santa rides the same season window. */
const FESTIVE = isHolidayWindow(new Date());

/**
 * Store footer. Only links to surfaces that exist today — policy,
 * account and content pages land with their phases and will be added
 * here (no dead links by design).
 */
export function Footer() {
  return (
    <footer className="site-chrome border-t border-line bg-bg-subtle">
      <div className="container-v grid gap-10 py-12 md:grid-cols-[1.2fr_2fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm leading-relaxed text-fg-muted">
            {site.description}
          </p>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-fg-subtle">
            {site.taglineCaps}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <nav aria-label="Shop by platform">
            <p className="pb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
              Shop
            </p>
            <ul className="flex flex-col gap-2">
              {primaryNav.slice(0, 6).map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/c/${cat.slug}`}
                    className="text-[13px] text-fg-muted transition-colors hover:text-accent"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="More categories">
            <p className="pb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
              More
            </p>
            <ul className="flex flex-col gap-2">
              {secondaryNav.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/c/${cat.slug}`}
                    className="text-[13px] text-fg-muted transition-colors hover:text-accent"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/c/all"
                  className="text-[13px] text-fg-muted transition-colors hover:text-accent"
                >
                  All products
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Build status">
            <p className="pb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
              Platform status
            </p>
            <ul className="flex flex-col gap-2 text-[13px] text-fg-muted">
              <li>Storefront foundation — live</li>
              <li>Accounts, wishlist, checkout — Phase 4–5</li>
              <li>Admin studio — Phase 6</li>
            </ul>
          </nav>
        </div>
      </div>

      {/* Winter scene — the long snow trail with the tree and waving santa
          stand on the left, under the brand column (holiday window only). */}
      {FESTIVE && <WinterScene className="w-full" />}

        <div className="border-t border-line">
        <div className="container-v flex flex-wrap items-center justify-between gap-2 py-4">
          <p className="text-xs text-fg-subtle">
            © {site.copyrightYear} {site.name} · Built for gamers in {site.country}
          </p>
        </div>
      </div>
    </footer>
  );
}
