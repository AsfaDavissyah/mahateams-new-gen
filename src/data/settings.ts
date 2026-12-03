import "server-only";

import { prisma } from "@/lib/prisma";

/** Studio + rules + policy aktif untuk settings super admin. */
export async function getStudioSettings() {
  return prisma.studio.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      latitude: true,
      longitude: true,
      radiusMeters: true,
      weekStartDay: true,
      weeklyWorkRules: {
        select: {
          dayOfWeek: true,
          isWorkday: true,
          isOptional: true,
          workStartTime: true,
          workEndTime: true,
        },
        orderBy: { dayOfWeek: "asc" },
      },
      policies: {
        where: { isActive: true },
        select: {
          checkInTime: true,
          checkOutTime: true,
          graceMinutes: true,
          alphaCutoffTime: true,
        },
        take: 1,
      },
    },
  });
}
