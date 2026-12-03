import "server-only";

import { prisma } from "@/lib/prisma";

/** Studio aktif untuk filter dropdown (sama seperti laporan-presensi). */
export async function getActiveStudios() {
  return prisma.studio.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

/** Studio scope: super admin lihat semua, admin hanya studionya. */
export async function getStudiosForScope(
  isSuperAdmin: boolean,
  defaultStudioId: string | null
) {
  if (isSuperAdmin) return getActiveStudios();
  if (!defaultStudioId) return [];
  return prisma.studio.findMany({
    where: { id: defaultStudioId, isActive: true },
    select: { id: true, name: true },
  });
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
