"use client";

import { Bell, BellOff, Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/community";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import type { NotificationDisplay } from "@/lib/services/notifications";

/**
 * Header notifications dropdown. Sign-in gated by the server wrapper —
 * signed-out visitors never see the bell, so there's no fake state.
 */
export function NotificationBellButton({
  items,
  unread,
}: {
  items: NotificationDisplay[];
  unread: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mounted = useMounted();

  function markOne(id: string) {
    startTransition(async () => {
      await markNotificationReadAction(id);
      router.refresh();
    });
  }

  function markAll() {
    startTransition(async () => {
      await markAllNotificationsReadAction();
      router.refresh();
    });
  }

  return (
    <div className="relative">
      <button
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex size-9 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        {unread > 0 ? <Bell className="size-[18px]" aria-hidden="true" /> : <BellOff className="size-[18px]" aria-hidden="true" />}
        {mounted && unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-semibold leading-4 text-accent-fg">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute right-0 z-50 mt-2 w-80 rounded-lg border border-line bg-surface-1 p-3 shadow-xl">
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-semibold text-fg">Notifications</p>
              {unread > 0 && (
                <Button variant="ghost" size="sm" disabled={pending} onClick={markAll}>
                  <Check className="size-3.5" aria-hidden="true" /> Mark all read
                </Button>
              )}
            </div>
            {items.length === 0 ? (
              <p className="mt-3 text-[13px] leading-relaxed text-fg-muted">
                Nothing yet. Set a price alert on a product and drops land here —
                notifications stay in-app (no email is sent in this build).
              </p>
            ) : (
              <ul className="mt-2 flex max-h-80 flex-col divide-y divide-line overflow-y-auto">
                {items.map((n) => (
                  <li key={n.id} className={cn("flex gap-2 py-2.5", n.readAt === null && "font-medium")}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-fg">{n.title}</p>
                      <p className="mt-0.5 text-[12px] font-normal leading-snug text-fg-muted">{n.body}</p>
                      <div className="mt-1.5 flex items-center gap-3">
                        {n.href && (
                          <Link
                            href={n.href}
                            onClick={() => setOpen(false)}
                            className="text-[12px] font-medium text-accent hover:underline"
                          >
                            View product
                          </Link>
                        )}
                        {n.readAt === null && (
                          <button
                            onClick={() => markOne(n.id)}
                            disabled={pending}
                            className="text-[12px] text-fg-subtle transition-colors hover:text-fg"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                    {n.readAt === null && (
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[11px] text-fg-subtle">
              <span>In-app only — no email in this build.</span>
              <ChevronDown className="hidden" aria-hidden="true" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
