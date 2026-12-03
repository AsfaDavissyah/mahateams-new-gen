import "server-only";

import { prisma } from "@/lib/prisma";
import { getActivePlacementStudioId } from "@/data/requests";

/** Record attendance hari ini untuk user (status ringkas di login/QR). */
export async function getTodayAttendanceSummary(
  userId: string,
  todayDate: Date
) {
  return prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: { userId, attendanceDate: todayDate },
    },
    select: {
      checkInAt: true,
      checkOutAt: true,
      status: true,
      lateMinutes: true,
      workMode: true,
    },
  });
}

/** Policy studio aktif untuk cek eligibility check-out. */
export async function getStudioPolicyForCheckout(
  userId: string,
  fallbackStudioId: string | null
) {
  const currentStudioId = await getActivePlacementStudioId(
    userId,
    fallbackStudioId
  );
  if (!currentStudioId) return null;

  return prisma.attendancePolicy.findFirst({
    where: { studioId: currentStudioId, isActive: true },
    orderBy: { createdAt: "desc" },
    select: { checkInTime: true, checkOutTime: true },
  });
}

/** Record attendance hari ini fokus mood (halaman Daily Mood). */
export async function getTodayMoodRecord(
  userId: string,
  todayDate: Date
) {
  return prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: { userId, attendanceDate: todayDate },
    },
    select: {
      id: true,
      mood: true,
      moodNote: true,
      checkInAt: true,
      workMode: true,
      wfhPlan: true,
    },
  });
}

/** Jadwal kerja personal hari ini. */
export async function getTodayPersonalSchedule(
  userId: string,
  todayDate: Date
) {
  return prisma.personalWorkSchedule.findUnique({
    where: {
      userId_workDate: { userId, workDate: todayDate },
    },
    select: { workMode: true },
  });
}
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

/** Riwayat presensi personal untuk satu bulan. */
export async function getPersonalAttendanceHistory(
  userId: string,
  monthStart: Date,
  nextMonthStart: Date
) {
  const monthFilter = {
    userId,
    attendanceDate: { gte: monthStart, lt: nextMonthStart },
  };

  const [
    total,
    onTime,
    late,
    wfh,
    alpha,
    leave,
    lateSum,
    records,
  ] = await Promise.all([
    prisma.attendanceRecord.count({ where: monthFilter }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: { in: ["PRESENT", "ON_TIME", "DISPENSATION"] } },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: "LATE" },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, OR: [{ status: "WFH" }, { workMode: "WFH" }] },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: "ALPHA" },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: { in: ["SICK", "PERMISSION", "LEAVE"] } },
    }),
    prisma.attendanceRecord.aggregate({
      where: monthFilter,
      _sum: { lateMinutes: true, earlyCheckoutMinutes: true },
    }),
    prisma.attendanceRecord.findMany({
      where: monthFilter,
      orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
      select: PERSONAL_SELECT,
    }),
  ]);

  const stats: PersonalAttendanceStats = {
    total,
    onTime,
    late,
    wfh,
    alpha,
    leave,
    onTimeRate: total > 0 ? Math.round((onTime / total) * 100) : 100,
    totalLateMinutes: lateSum._sum.lateMinutes ?? 0,
    totalEarlyMinutes: lateSum._sum.earlyCheckoutMinutes ?? 0,
  };

  return { records, stats };
}
