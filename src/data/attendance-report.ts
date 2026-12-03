import "server-only";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export type ReportScope = {
  start: Date;
  endExclusive: Date;
  /** Studio scope; undefined = semua studio (super admin). */
  selectedStudioId?: string;
};

/** Filter rentang tanggal + studio scope untuk laporan presensi. */
export function buildReportWhere({
  start,
  endExclusive,
  selectedStudioId,
}: ReportScope): Prisma.AttendanceRecordWhereInput {
  return {
    attendanceDate: { gte: start, lt: endExclusive },
    ...(selectedStudioId
      ? {
          OR: [
            { ownerStudioId: selectedStudioId },
            { locationStudioId: selectedStudioId },
          ],
        }
      : {}),
  };
}

/** GroupBy status untuk ringkasan metrik. */
export async function getAttendanceStatusGroups(
  where: Prisma.AttendanceRecordWhereInput
) {
  return prisma.attendanceRecord.groupBy({
    by: ["status"],
    where,
    _count: { _all: true },
  });
}

const REPORT_RECORD_SELECT = {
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
  checkInLatitude: true,
  checkInLongitude: true,
  checkOutLatitude: true,
  checkOutLongitude: true,
  isManualCorrection: true,
  mood: true,
  moodNote: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      memberStatus: true,
      currentMood: true,
      workDayBalance: true,
      annualLeaveBalance: true,
      notes: true,
      defaultStudio: { select: { name: true } },
      internProfile: {
        select: {
          program: true,
          institution: true,
          startDate: true,
          endDate: true,
          mentor: { select: { name: true } },
        },
      },
      attendanceRecords: {
        orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }] as Prisma.AttendanceRecordOrderByWithRelationInput[],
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
  },
  createdBy: { select: { name: true } },
  ownerStudio: { select: { name: true } },
  locationStudio: { select: { name: true } },
  wfhPlan: true,
  wfhReport: true,
} satisfies Prisma.AttendanceRecordSelect;

/** Detail records laporan (maks 500). */
export async function getReportDetailRecords(
  where: Prisma.AttendanceRecordWhereInput
) {
  return prisma.attendanceRecord.findMany({
    take: 500,
    where,
    orderBy: [{ attendanceDate: "desc" }, { user: { name: "asc" } }],
    select: REPORT_RECORD_SELECT,
  });
}

/** Studio aktif untuk filter dropdown. */
export async function getActiveStudios() {
  return prisma.studio.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
