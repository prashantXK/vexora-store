"use client";

import { Heart, LayoutDashboard, LogOut, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Signed-in header control: avatar trigger, account links, sign out.
 * The server streams user info into this client component (see
 * account-area.tsx) — the dropdown itself is purely presentational.
 * `isAdmin` adds the admin-dashboard entry, which never renders for
 * customer accounts.
 */
export function AccountMenu({
  name,
  email,
  isAdmin = false,
}: {
  name: string;
  email: string;
  isAdmin?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open account menu"
        className="inline-flex h-9 items-center gap-2 rounded-md px-2 text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent data-[state=open]:bg-surface-2 data-[state=open]:text-fg"
      >
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/15 font-mono text-[11px] font-semibold uppercase text-accent">
          {name.slice(0, 1)}
        </span>
        <span className="hidden max-w-28 truncate text-[13px] font-medium lg:block">
          {name}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="px-2.5 py-2">
          <span className="block truncate text-[13px] font-semibold text-fg">{name}</span>
          <span className="block truncate text-[11px] text-fg-subtle">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <LayoutDashboard className="size-4 text-accent" aria-hidden="true" /> Dashboard
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserRound className="size-4 text-fg-subtle" aria-hidden="true" /> Account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/orders">
            <Package className="size-4 text-fg-subtle" aria-hidden="true" /> Your orders
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/addresses">
            <MapPin className="size-4 text-fg-subtle" aria-hidden="true" /> Addresses
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/wishlist">
            <Heart className="size-4 text-fg-subtle" aria-hidden="true" /> Wishlist
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <form action={logoutAction} className="w-full">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-fg outline-none hover:bg-surface-2"
            >
              <LogOut className="size-4 text-fg-subtle" aria-hidden="true" /> Sign out
            </button>
          </form>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Compact sign-in pill for signed-out visitors. */
export function SignInLink() {
  return (
    <Link
      href="/login"
      className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-[13px] font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
    >
      <UserRound className="size-[18px]" aria-hidden="true" />
      <span className="hidden sm:block">Sign in</span>
    </Link>
  );
}
