import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/infra/cache-tags";
import { prisma } from "@/lib/infra/prisma";

/** Studio + rules + policy aktif untuk settings super admin, cached. */
export async function getStudioSettings() {
  return unstable_cache(
    async () =>
      prisma.studio.findMany({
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
      }),
    ["studio-settings"],
    { tags: [CACHE_TAGS.studios, CACHE_TAGS.workdayRules], revalidate: 1800 }
  )();
}
