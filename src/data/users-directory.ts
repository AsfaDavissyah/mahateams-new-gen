import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/infra/prisma";

/** User directory untuk manajemen roles/users. */
export async function getUsersDirectory(
  scope: Prisma.UserWhereInput
) {
  return prisma.user.findMany({
    where: scope,
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      birthDate: true,
      role: true,
      memberStatus: true,
      accountStatus: true,
      annualLeaveBalance: true,
      workDayBalance: true,
      defaultStudioId: true,
      picketDay: true,
      notes: true,
      currentMood: true,
      defaultStudio: { select: { name: true } },
      placements: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          studioId: true,
          startDate: true,
          studio: { select: { name: true } },
        },
      },
      internProfile: {
        select: {
          program: true,
          institution: true,
          startDate: true,
          endDate: true,
          mentorId: true,
        },
      },
      attendanceRecords: {
        orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          attendanceDate: true,
          workMode: true,
          status: true,
          checkInAt: true,
          checkOutAt: true,
          lateMinutes: true,
          mood: true,
        },
      },
    },
  });
}

/** Studio untuk scope admin: hanya studionya sendiri; super admin: semua. */
export async function getStudiosForScope(
  isSuperAdmin: boolean,
  defaultStudioId: string | null
) {
  if (isSuperAdmin) {
    return prisma.studio.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
  }
  if (!defaultStudioId) return [];
  return prisma.studio.findMany({
    where: { id: defaultStudioId, isActive: true },
    select: { id: true, name: true },
  });
}

/** Kandidat mentor: ADMIN semua atau MEMBER TEAM, scope studio. */
export async function getMentorCandidates(
  isSuperAdmin: boolean,
  defaultStudioId: string | null
) {
  const baseWhere: Prisma.UserWhereInput = {
    accountStatus: "ACTIVE",
    OR: [{ role: "ADMIN" }, { role: "MEMBER", memberStatus: "TEAM" }],
  };

  return prisma.user.findMany({
    where: isSuperAdmin
      ? baseWhere
      : { ...baseWhere, defaultStudioId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
