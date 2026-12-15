import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/infra/cache-tags";
import { prisma } from "@/lib/infra/prisma";

/** Inbox notifikasi user (maks 50 terbaru). */
export async function getNotificationInbox(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

/** Unread notifications untuk bell di dashboard shell (5 terbaru), cached by user tag. */
export async function getUnreadNotifications(userId: string) {
  return unstable_cache(
    async () => {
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
    },
    ["unread-notifications", userId],
    {
      tags: [CACHE_TAGS.notifications(userId), CACHE_TAGS.notificationsAll],
      revalidate: 300,
    }
  )();
}
