"use server";

import { requireAnyRole } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import type { AttendanceRecordItem, MonthlyStats } from "./riwayat-presensi-table-client";

export async function fetchMonthlyAttendanceAction(monthKey: string): Promise<{
  records: AttendanceRecordItem[];
  stats: MonthlyStats;
  monthLabel: string;
}> {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);

  let selectedYear = new Date().getFullYear();
  let selectedMonth = new Date().getMonth() + 1;

  if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [y, m] = monthKey.split("-").map(Number);
    if (y >= 2020 && y <= 2035 && m >= 1 && m <= 12) {
      selectedYear = y;
      selectedMonth = m;
    }
  }

  const monthStart = new Date(Date.UTC(selectedYear, selectedMonth - 1, 1));
  const nextMonthStart = new Date(Date.UTC(selectedYear, selectedMonth, 1));

  const monthFilter = {
    userId: currentUser.id,
    attendanceDate: { gte: monthStart, lt: nextMonthStart },
  };

  const [total, onTime, late, wfh, alpha, leave, lateSum, records] = await Promise.all([
    prisma.attendanceRecord.count({ where: monthFilter }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: { in: ["PRESENT", "ON_TIME", "DISPENSATION"] } },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: "LATE" },
    }),
    prisma.attendanceRecord.count({
      where: {
        ...monthFilter,
        OR: [{ status: "WFH" }, { workMode: "WFH" }],
      },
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
      select: {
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
      },
    }),
  ]);

  const onTimeRate = total > 0 ? Math.round((onTime / total) * 100) : 100;
  const totalLateMinutes = lateSum._sum.lateMinutes ?? 0;
  const totalEarlyMinutes = lateSum._sum.earlyCheckoutMinutes ?? 0;

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthStart);

  return {
    records,
    stats: {
      total,
      onTime,
      late,
      wfh,
      alpha,
      leave,
      onTimeRate,
      totalLateMinutes,
      totalEarlyMinutes,
      workDayBalance: currentUser.workDayBalance,
    },
    monthLabel,
  };
}
