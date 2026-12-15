import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/infra/cache-tags";
import { prisma } from "@/lib/infra/prisma";

/** Studio aktif untuk filter dropdown (sama seperti laporan-presensi), cached. */
export async function getActiveStudios() {
  return unstable_cache(
    async () =>
      prisma.studio.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ["active-studios"],
    { tags: [CACHE_TAGS.studios], revalidate: 1800 }
  )();
}

/** Studio scope: super admin lihat semua, admin hanya studionya. */
export async function getStudiosForScope(
  isSuperAdmin: boolean,
  defaultStudioId: string | null
) {
  if (isSuperAdmin) return getActiveStudios();
  if (!defaultStudioId) return [];
  const studios = await getActiveStudios();
  return studios.filter((s) => s.id === defaultStudioId);
}

/** Members piket board: aktif, non-SUPER_ADMIN, scope studio. */
export async function getPicketMembers(
  filterStudioId: string,
  todayDate: Date
) {
  return prisma.user.findMany({
    where: {
      accountStatus: "ACTIVE",
      role: { not: "SUPER_ADMIN" },
      ...(filterStudioId ? { defaultStudioId: filterStudioId } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      memberStatus: true,
      picketDay: true,
      defaultStudioId: true,
      defaultStudio: { select: { id: true, name: true } },
      attendanceRecords: {
        where: { attendanceDate: todayDate },
        select: { mood: true },
        take: 1,
      },
    },
    orderBy: { name: "asc" },
  });
}
