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
