import { Suspense } from "react";

import { NotificationBellButton } from "@/components/layout/notification-bell-button";
import { getSessionUser } from "@/lib/auth/session";
import { getNotifications, getUnreadCount } from "@/lib/services/notifications";

/**
 * Session-aware header slot for in-app notifications. Dynamic IO streams
 * inside Suspense exactly like the account menu — the header shell renders
 * instantly. In-app only: no email is sent (SMTP is not configured), which
 * the empty state says plainly.
 */
export function NotificationBell() {
  return (
    <Suspense
      fallback={
        <div className="size-9 animate-pulse rounded-md bg-surface-2" aria-hidden="true" />
      }
    >
      <NotificationBellContent />
    </Suspense>
  );
}

async function NotificationBellContent() {
  const user = await getSessionUser();
  if (!user) return null;
  const [items, unread] = await Promise.all([
    getNotifications(user.id, 8),
    getUnreadCount(user.id),
  ]);
  return <NotificationBellButton items={items} unread={unread} />;
}
