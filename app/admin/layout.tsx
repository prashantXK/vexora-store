import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { AdminNavLink } from "@/components/admin/nav-link";
import { requirePermission } from "@/lib/auth/rbac";

export const metadata: Metadata = {
  title: "Admin",
  description: "Vexora store administration.",
};

// Icon names, not components — the nav rows render inside the client
// AdminNavLink, and functions cannot cross the server/client boundary.
const NAV = [
  { href: "/admin", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/admin/products", label: "Products", icon: "Package" },
  { href: "/admin/orders", label: "Orders", icon: "ReceiptText" },
  { href: "/admin/inventory", label: "Inventory", icon: "Store" },
  { href: "/admin/marketing", label: "Marketing", icon: "Megaphone" },
  { href: "/admin/bundles", label: "Bundles", icon: "Boxes" },
  { href: "/admin/reviews", label: "Reviews", icon: "MessageSquareText" },
  { href: "/admin/returns", label: "Returns", icon: "Undo2" },
  { href: "/admin/appearance", label: "Appearance", icon: "Palette" },
  { href: "/admin/roles", label: "Roles & users", icon: "ShieldCheck" },
  { href: "/admin/audit", label: "Audit trail", icon: "ScrollText" },
] satisfies { href: string; label: string; icon: string }[];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-v py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-eyebrow">Admin</p>
          <h1 className="text-display mt-1 text-3xl">Store operations</h1>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1.5 text-[13px] font-medium text-fg-muted transition-colors hover:text-accent"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" /> Storefront
        </Link>
      </div>

      {/* Session + per-page data stream inside Suspense — Cache Components
          requires it for admin IO, and it keeps hydration intact so server
          action forms stay bound. */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <Suspense fallback={<SidebarFallback />}>
          <Sidebar />
        </Suspense>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

async function Sidebar() {
  const user = await requirePermission("admin:access", "/admin");

  return (
    <nav aria-label="Admin sections" className="lg:sticky lg:top-24 lg:self-start">
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {NAV.map((item) => (
          <AdminNavLink key={item.href} href={item.href} label={item.label} icon={item.icon} />
        ))}
      </div>
      <div className="mt-4 hidden border-t border-line pt-4 lg:block">
        <p className="text-[11px] uppercase tracking-[0.14em] text-fg-subtle">Signed in as</p>
        <p className="mt-1 truncate text-[13px] font-medium text-fg">{user.email}</p>
        <Badge tone="accent" className="mt-2">
          {user.role}
        </Badge>
      </div>
    </nav>
  );
}

function SidebarFallback() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-1.5">
      {NAV.map((item) => (
        <div key={item.href} className="h-9 rounded-md bg-surface-2" />
      ))}
    </div>
  );
}
