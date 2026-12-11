"use client";

import {
  Boxes,
  Undo2,
  LayoutDashboard,
  Megaphone,
  MessageSquareText,
  Package,
  Palette,
  ReceiptText,
  ScrollText,
  ShieldCheck,
  Store,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/**
 * Icon registry for the admin sidebar — the server layout passes names
 * (functions can't cross the server/client boundary), this client
 * component resolves them.
 */
const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Package,
  ReceiptText,
  Store,
  Megaphone,
  Boxes,
  MessageSquareText,
  Palette,
  ShieldCheck,
  ScrollText,
  Undo2,
};

/** Admin sidebar link with programmatic active state (aria-current). */
export function AdminNavLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: string;
}) {
  const pathname = usePathname();
  const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const Icon = ICONS[icon] ?? ScrollText;

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
        active ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-accent-soft hover:text-accent",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}
