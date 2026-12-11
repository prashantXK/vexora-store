"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Logo } from "@/components/brand/logo";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { primaryNav, secondaryNav, site } from "@/lib/config/site";
import { cn } from "@/lib/utils";

/** Left drawer with the full category tree — the mobile navigation surface. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        aria-label="Open navigation menu"
        onClick={() => setOpen(true)}
        className="inline-flex size-9 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg lg:hidden"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
      <SheetContent side="left" label="Navigation" className="w-full max-w-sm">
        <div className="border-b border-line px-5 py-4">
          <SheetTitle asChild>
            <span>
              <Logo />
            </span>
          </SheetTitle>
          <SheetDescription className="mt-1">{site.tagline}</SheetDescription>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Store categories">
          <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
            Platforms & gear
          </p>
          <ul className="flex flex-col gap-0.5">
            {[...primaryNav, ...secondaryNav].map((cat) => {
              const href = `/c/${cat.slug}`;
              const active = pathname === href;
              return (
                <li key={cat.slug}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex flex-col rounded-md px-2 py-2 transition-colors",
                      active ? "bg-accent-soft text-accent" : "text-fg hover:bg-surface-2",
                    )}
                  >
                    <span className="text-sm font-medium">{cat.label}</span>
                    <span className="text-[11px] text-fg-subtle">{cat.short}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-line px-5 py-3">
          <p className="text-[11px] leading-relaxed text-fg-subtle">
            Account, wishlist and order tracking arrive with Phase 4.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
