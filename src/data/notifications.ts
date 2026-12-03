import "server-only";

import { prisma } from "@/lib/prisma";

/** Inbox notifikasi user (maks 50 terbaru). */
export async function getNotificationInbox(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

/** Unread notifications untuk bell di dashboard shell (5 terbaru). */
export async function getUnreadNotifications(userId: string) {
  const [unreadNotificationsList, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.notification.count({
      where: { userId, readAt: null },
    }),
  ]);

  const unreadNotifications = unreadNotificationsList.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  }));

  return { unreadNotifications, unreadCount };
}
