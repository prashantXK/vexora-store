import { MapPin, Star, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { deleteAddressAction, setDefaultAddressAction } from "@/app/actions/account";
import { AddressForm } from "@/components/account/address-form";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Your addresses",
  description: "Manage the addresses you ship to.",
};

interface PageProps {
  searchParams: Promise<{ edit?: string }>;
}

export default function AddressesPage({ searchParams }: PageProps) {
  return (
    <div className="container-v py-10 sm:py-14">
      {/* Static shell */}
      <header className="max-w-2xl">
        <p className="text-eyebrow">Account</p>
        <h1 className="text-display mt-2 text-4xl sm:text-5xl">Your addresses</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">
          Checkout in Phase 5 will offer these at the shipping step — nothing is
          invented, everything you enter here is what ships.
        </p>
      </header>
      <Suspense fallback={<div className="mt-8 h-72 animate-pulse rounded-lg bg-surface-2" />}>
        <AddressesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function FormSkeleton() {
  return <div className="h-80 animate-pulse rounded-lg bg-surface-2" />;
}

async function AddressesContent({ searchParams }: PageProps) {
  const user = await requireUser("/account/addresses");
  const { edit } = await searchParams;

  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  // Ownership-checked edit target; a foreign or stale id silently falls
  // back to "add new".
  const editing =
    edit && edit.length > 0
      ? (await prisma.address.findFirst({ where: { id: edit, userId: user.id } })) ?? null
      : null;

  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-5">
      {/* Address book */}
      <div className="flex flex-col gap-3 lg:col-span-2">
        {addresses.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-surface-1 px-6 py-12 text-center">
            <MapPin className="size-8 text-fg-subtle" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-fg">No addresses yet</p>
            <p className="max-w-xs text-[13px] text-fg-muted">
              Add your first delivery address with the form.
            </p>
          </div>
        )}
        {addresses.map((address) => (
          <div
            key={address.id}
            className="rounded-lg border border-line bg-surface-1 p-4 text-[13px] leading-relaxed"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
                {address.label}
              </span>
              {address.isDefault && (
                <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                  <Star className="size-3" aria-hidden="true" /> Default
                </span>
              )}
            </div>
            <p className="mt-2 font-medium text-fg">{address.fullName}</p>
            <p className="text-fg-muted">
              {address.line1}
              {address.line2 ? `, ${address.line2}` : ""}
            </p>
            <p className="text-fg-muted">
              {address.city}, {address.state} — {address.pincode}
            </p>
            <p className="text-fg-subtle">{address.phone}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/account/addresses?edit=${address.id}`}
                className="rounded-md border border-line px-3 py-1.5 text-[12px] font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                Edit
              </Link>
              {!address.isDefault && (
                <form action={setDefaultAddressAction}>
                  <input type="hidden" name="id" value={address.id} />
                  <button
                    type="submit"
                    className="rounded-md border border-line px-3 py-1.5 text-[12px] font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                  >
                    Set default
                  </button>
                </form>
              )}
              <form action={deleteAddressAction}>
                <input type="hidden" name="id" value={address.id} />
                <button
                  type="submit"
                  aria-label={`Delete ${address.label} address`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[12px] font-medium text-fg-subtle transition-colors hover:border-danger/40 hover:text-danger"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" /> Delete
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      {/* Add / edit form */}
      <div className="rounded-lg border border-line bg-surface-1 p-5 lg:col-span-3">
        <h2 className="font-display text-lg font-semibold text-fg">
          {editing ? `Edit ${editing.label.toLowerCase()} address` : "Add an address"}
        </h2>
        <p className="mt-1 text-[13px] text-fg-muted">
          {editing ? (
            <>
              Editing saved address —{" "}
              <Link href="/account/addresses" className="text-accent hover:underline">
                cancel and add a new one instead
              </Link>
            </>
          ) : (
            "Indian mobile number and 6-digit PIN — validated before anything is saved."
          )}
        </p>
        <div className="mt-5">
          {editing ? (
            <Suspense fallback={<FormSkeleton />}>
              <AddressForm
                editMode
                defaults={{
                  id: editing.id,
                  label: editing.label,
                  fullName: editing.fullName,
                  phone: editing.phone,
                  line1: editing.line1,
                  line2: editing.line2 ?? "",
                  city: editing.city,
                  state: editing.state,
                  pincode: editing.pincode,
                  isDefault: editing.isDefault,
                }}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<FormSkeleton />}>
              <AddressForm />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
}
