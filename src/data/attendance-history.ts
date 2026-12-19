import "server-only";

import { dateOnlyFromKey } from "@/lib/attendance/attendance-time";
import { prisma } from "@/lib/infra/prisma";

export type PersonalAttendanceRecord = {
  id: string;
  attendanceDate: Date;
  workMode: string;
  status: string;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  lateMinutes: number;
  earlyCheckoutMinutes: number;
  mood: string | null;
  moodNote: string | null;
  wfhPlan: string | null;
  wfhReport: string | null;
  isManualCorrection: boolean;
  extraWorkdayBalanceApplied: boolean;
  locationValidationStatus: string | null;
  distanceMeters: number | null;
  ownerStudio: { id: string; name: string } | null;
  locationStudio: { id: string; name: string } | null;
  corrections: Array<{ id: string; status: string; newStatus: string; createdAt: Date }>;
};

export type PersonalAttendanceStats = {
  total: number;
  onTime: number;
  late: number;
  wfh: number;
  alpha: number;
  leave: number;
  onTimeRate: number;
  totalLateMinutes: number;
  totalEarlyMinutes: number;
};

const PERSONAL_SELECT = {
  id: true,
  attendanceDate: true,
  workMode: true,
  status: true,
  checkInAt: true,
  checkOutAt: true,
  lateMinutes: true,
  earlyCheckoutMinutes: true,
  mood: true,
  moodNote: true,
  wfhPlan: true,
  wfhReport: true,
  isManualCorrection: true,
  extraWorkdayBalanceApplied: true,
  locationValidationStatus: true,
  distanceMeters: true,
  ownerStudio: { select: { id: true, name: true } },
  locationStudio: { select: { id: true, name: true } },
  corrections: {
    select: {
      id: true,
      status: true,
      newStatus: true,
      createdAt: true,
    },
  },
} as const;

export function computePersonalAttendanceStats(
  records: ReadonlyArray<{
    status: string;
    workMode: string;
    lateMinutes: number;
    earlyCheckoutMinutes: number;
  }>
): PersonalAttendanceStats {
  const total = records.length;
  let onTime = 0;
  let late = 0;
  let wfh = 0;
  let alpha = 0;
  let leave = 0;
  let totalLateMinutes = 0;
  let totalEarlyMinutes = 0;

  for (const r of records) {
    if (r.status === "PRESENT" || r.status === "ON_TIME" || r.status === "DISPENSATION") {
      onTime++;
    } else if (r.status === "LATE") {
      late++;
    } else if (r.status === "ALPHA") {
      alpha++;
    } else if (r.status === "SICK" || r.status === "PERMISSION" || r.status === "LEAVE") {
      leave++;
    }

    if (r.status === "WFH" || r.workMode === "WFH") {
      wfh++;
    }

    totalLateMinutes += r.lateMinutes ?? 0;
    totalEarlyMinutes += r.earlyCheckoutMinutes ?? 0;
  }

  return {
    total,
    onTime,
    late,
    wfh,
    alpha,
    leave,
    onTimeRate: total > 0 ? Math.round((onTime / total) * 100) : 100,
    totalLateMinutes,
    totalEarlyMinutes,
  };
}

/** Riwayat presensi personal untuk satu bulan (1 query; statistik dihitung dari baris bulan). */
export async function getPersonalAttendanceHistory(
  userId: string,
  monthStart: Date,
  nextMonthStart: Date
) {
  const records = await prisma.attendanceRecord.findMany({
    where: {
      userId,
      attendanceDate: { gte: monthStart, lt: nextMonthStart },
    },
    orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
    select: PERSONAL_SELECT,
  });

  return {
    records,
    stats: computePersonalAttendanceStats(records),
  };
}

/** Detail satu record presensi personal berdasarkan tanggal "YYYY-MM-DD". */
export async function getPersonalAttendanceRecordByDate(userId: string, dateKey: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  return prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: {
        userId,
        attendanceDate: dateOnlyFromKey(dateKey),
      },
    },
    select: PERSONAL_SELECT,
  });
}
