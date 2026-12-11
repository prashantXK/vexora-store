import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Restricted",
  description: "You don't have access to this area.",
};

/** 403-equivalent page for permission-denied admin routes. */
export default function RestrictedPage() {
  return (
    <div className="container-v flex flex-col items-center gap-3 py-24 text-center">
      <p className="text-eyebrow">Error 403</p>
      <h1 className="text-display mt-2 text-4xl">Restricted area</h1>
      <p className="max-w-md text-[15px] text-fg-muted">
        Your account doesn&apos;t have the admin permission for this area. If
        you believe this is wrong, ask a store admin to grant access.
      </p>
      <Link href="/" className="mt-3 text-sm font-medium text-accent hover:underline">
        Back to the storefront
      </Link>
    </div>
  );
}
