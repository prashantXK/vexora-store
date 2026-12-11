/**
 * Notifications service — in-app only. SMTP is not configured in the
 * sandbox, so nothing here pretends to send email: the storefront bell
 * reads these rows, and price-drop evaluation writes them.
 */

import { prisma } from "@/lib/db/prisma";

export interface NotificationDisplay {
  id: string;
  kind: string;
  title: string;
  body: string;
  href: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export async function getNotifications(userId: string, take = 10): Promise<NotificationDisplay[]> {
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
  });
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    href: r.href,
    readAt: r.readAt,
    createdAt: r.createdAt,
  }));
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markRead(userId: string, id: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function markAllRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
