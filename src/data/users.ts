import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/infra/prisma";

/** Data metric MINUS_WORKDAYS: count + daftar user bersaldo negatif. */
export async function getMinusWorkdayData({
  studioId,
  memberStatus,
  searchQuery,
}: {
  studioId: string | undefined;
  memberStatus: "ALL" | "TEAM" | "INTERN";
  searchQuery: string;
}) {
  const userWhere: Prisma.UserWhereInput = {
    role: { not: "SUPER_ADMIN" },
    accountStatus: "ACTIVE",
    workDayBalance: { lt: 0 },
    ...(studioId ? { defaultStudioId: studioId } : {}),
    ...(memberStatus !== "ALL" ? { memberStatus } : {}),
    ...(searchQuery
      ? {
          OR: [
            { name: { contains: searchQuery, mode: "insensitive" } },
            { email: { contains: searchQuery, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [count, users] = await Promise.all([
    prisma.user.count({ where: userWhere }),
    prisma.user.findMany({
      where: userWhere,
      orderBy: { workDayBalance: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        memberStatus: true,
        workDayBalance: true,
        internProfile: {
          select: {
            startDate: true,
            endDate: true,
          },
        },
        defaultStudio: { select: { name: true } },
        placements: {
          where: { status: "ACTIVE" },
          take: 1,
          select: { studio: { select: { name: true } } },
        },
        attendanceRecords: {
          take: 1,
          orderBy: { attendanceDate: "desc" },
          select: { attendanceDate: true, checkInAt: true, status: true },
        },
      },
    }),
  ]);

  return { count, users };
}

const METRIC_RECORD_SELECT = {
  id: true,
  attendanceDate: true,
  workMode: true,
  status: true,
  checkInAt: true,
  checkOutAt: true,
  lateMinutes: true,
  earlyCheckoutMinutes: true,
  locationValidationStatus: true,
  distanceMeters: true,
  isManualCorrection: true,
  mood: true,
  moodNote: true,
  createdAt: true,
  updatedAt: true,
  wfhPlan: true,
  wfhReport: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      memberStatus: true,
      defaultStudio: { select: { name: true } },
    },
  },
  ownerStudio: { select: { name: true } },
  locationStudio: { select: { name: true } },
} as const;

/** Detail records untuk halaman metric detail (maks 500). */
export async function getMetricDetailRecords(
  where: Prisma.AttendanceRecordWhereInput
) {
  return prisma.attendanceRecord.findMany({
    take: 500,
    where,
    orderBy: [{ attendanceDate: "desc" }, { user: { name: "asc" } }],
    select: METRIC_RECORD_SELECT,
  });
}
