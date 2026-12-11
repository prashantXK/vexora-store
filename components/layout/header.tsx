"use client";

import { Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { CartDrawer } from "@/components/layout/cart-drawer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SearchDialog, SearchTrigger, useGlobalSearchShortcut } from "@/components/layout/search-dialog";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useMounted } from "@/hooks/use-mounted";
import { primaryNav } from "@/lib/config/site";
import { cn } from "@/lib/utils";
import { cartCount, useCart } from "@/store/cart";

function CartButton() {
  const lines = useCart((s) => s.lines);
  const open = useCart((s) => s.open);
  const mounted = useMounted();

  const count = mounted ? cartCount(lines) : 0;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          aria-label={`Open cart${count > 0 ? `, ${count} items` : ""}`}
          onClick={open}
          className="relative inline-flex size-9 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <ShoppingBag className="size-[18px]" aria-hidden="true" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-semibold leading-4 text-accent-fg">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent>Cart</TooltipContent>
    </Tooltip>
  );
}

/**
 * Sticky store header: utility row (logo / search / actions) plus the
 * category rail on desktop. One component for all breakpoints — the
 * mobile drawer is a surface, not a duplicate header. The account slot
 * is a server-rendered element passed from the root layout so the
 * session lookup streams independently of this client component.
 */
export function Header({
  account,
  notifications,
}: {
  account?: ReactNode;
  notifications?: ReactNode;
}) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  useGlobalSearchShortcut(() => setSearchOpen(true));

  return (
    <>
      <header className="site-chrome sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="container-v flex h-16 items-center gap-3 lg:gap-6">
          <MobileNav />

          <Link
            href="/"
            aria-label="Vexora home"
            className="flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Logo markClassName="size-7" />
          </Link>

          {/* Desktop search */}
          <div className="hidden flex-1 md:block md:max-w-xl lg:mx-auto">
            <SearchTrigger onOpen={() => setSearchOpen(true)} />
          </div>

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <button
              aria-label="Search"
              onClick={() => setSearchOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg md:hidden"
            >
              <Search className="size-[18px]" aria-hidden="true" />
            </button>
            <ThemeToggle />
            <CartButton />
            {notifications}
            {account}
          </div>
        </div>

        {/* Category rail — desktop */}
        <nav aria-label="Store categories" className="hidden border-t border-line lg:block">
          <div className="container-v flex h-11 items-center gap-1 overflow-x-auto no-scrollbar">
            {primaryNav.map((cat) => {
              const href = `/c/${cat.slug}`;
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={cat.slug}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                    active ? "text-accent" : "text-fg-muted hover:text-fg",
                  )}
                >
                  {cat.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-3 -bottom-[9px] h-0.5 rounded-full transition-opacity",
                      active ? "bg-accent opacity-100" : "opacity-0",
                    )}
                  />
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <CartDrawer />
    </>
  );
}
