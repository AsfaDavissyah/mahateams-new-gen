"use server";

import { getCurrentUser } from "@/lib/auth/auth";
import { getUnreadNotifications } from "@/data/notifications";
import { prisma } from "@/lib/infra/prisma";
import { revalidateNotifications } from "@/lib/infra/revalidate";

export async function getUnreadCountAction() {
  const user = await getCurrentUser();
  if (!user) return 0;

  return prisma.notification.count({
    where: {
      userId: user.id,
      readAt: null,
    },
  });
}

export async function getUnreadBellStateAction() {
  const user = await getCurrentUser();
  if (!user) {
    return { unreadNotifications: [], unreadCount: 0 };
  }

  return getUnreadNotifications(user.id);
}

export async function markNotificationReadAction(id: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.updateMany({
    where: {
      id,
      userId: user.id,
    },
    data: {
      readAt: new Date(),
    },
  });

  revalidateNotifications(user.id);
  return { success: true };
}

export async function markAllNotificationsReadAction() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.updateMany({
    where: {
      userId: user.id,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  revalidateNotifications(user.id);
  return { success: true };
}

export async function deleteAllNotificationsAction() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.deleteMany({
    where: { userId: user.id },
  });

  revalidateNotifications(user.id);
  return { success: true };
}

export async function markNotificationReadFormAction(formData: FormData) {
  const id = formData.get("id");
  if (typeof id === "string" && id) {
    await markNotificationReadAction(id);
  }
}

export async function markAllNotificationsReadFormAction() {
  await markAllNotificationsReadAction();
}

export async function deleteAllNotificationsFormAction() {
  await deleteAllNotificationsAction();
}
