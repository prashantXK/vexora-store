import { Heart, MapPin, LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { logoutAction } from "@/app/actions/auth";
import { ProfileForm } from "@/components/account/profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/rbac";

export const metadata: Metadata = {
  title: "Your account",
  description: "Profile, addresses and wishlist.",
};

const ACCOUNT_NAV = [
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
] as const;

export default function AccountPage() {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Account</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Your account</h1>
      </header>
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-56 rounded-lg" />
      <Skeleton className="h-56 rounded-lg lg:col-span-2" />
    </div>
  );
}

async function AccountContent() {
  const user = await requireUser("/account");
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-3">
      {/* Identity + navigation */}
      <div className="flex flex-col gap-4">
        <div className="rounded-lg border border-line bg-surface-1 p-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-11 items-center justify-center rounded-full bg-accent/15 font-mono text-lg font-semibold uppercase text-accent">
              {user.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-[15px] font-semibold text-fg">{user.name}</p>
              <p className="truncate text-[12px] text-fg-subtle">{user.email}</p>
            </div>
          </div>
          <dl className="mt-4 grid gap-2 text-[12px]">
            <div className="flex justify-between gap-3">
              <dt className="text-fg-subtle">Role</dt>
              <dd className="font-mono uppercase tracking-[0.1em] text-fg-muted">{user.role}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fg-subtle">Member since</dt>
              <dd className="text-fg-muted">{memberSince}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-fg-subtle">Mobile</dt>
              <dd className="text-fg-muted">{user.phone ?? "—"}</dd>
            </div>
          </dl>
        </div>

        <nav aria-label="Account sections" className="rounded-lg border border-line bg-surface-1 p-2">
          {ACCOUNT_NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[13px] font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <Icon className="size-4" aria-hidden="true" /> {label}
            </Link>
          ))}
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-[13px] font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          </form>
        </nav>
      </div>

      {/* Profile editor */}
      <div className="rounded-lg border border-line bg-surface-1 p-5 lg:col-span-2">
        <h2 className="font-display text-lg font-semibold text-fg">Profile details</h2>
        <p className="mt-1 text-[13px] text-fg-muted">
          Your name and mobile travel with you to checkout in Phase 5.
        </p>
        <div className="mt-5">
          <ProfileForm name={user.name} phone={user.phone} />
        </div>
      </div>
    </div>
  );
}
