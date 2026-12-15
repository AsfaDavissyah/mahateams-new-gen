import "server-only";

import { prisma } from "@/lib/infra/prisma";
import {
  formatMonthLabel,
  getMonthRange,
  normalizeReportMonth,
  summarizeAttendanceStatuses,
} from "@/lib/attendance/attendance-report";
import { getJakartaDateKey, dateOnlyFromKey } from "@/lib/attendance/attendance-time";
import { getDailySignals } from "@/lib/signals/daily-signals";
import {
  getRawDailyTrendAllStudios,
  buildDailyTrend,
} from "@/data/admin-dashboard-trend";
import { getStudioRowsWithStats } from "@/data/super-admin-helpers";

/** Data lengkap dashboard super admin (semua studio). */
export async function getSuperAdminDashboardData(
  selectedMonthKey?: string
) {
  const month = normalizeReportMonth(selectedMonthKey);
  const { start: monthStart, endExclusive: monthEnd } = getMonthRange(month);

  const todayKey = getJakartaDateKey();
  const todayDate = dateOnlyFromKey(todayKey);

  // Last 90 days for daily trend chart
  const trendStart = new Date();
  trendStart.setDate(trendStart.getDate() - 89);
  trendStart.setHours(0, 0, 0, 0);

  const [
    studios,
    attendanceGroups,
    outsideRadiusThisMonth,
    pendingRequests,
    recentAttendance,
    picketToday,
    rawDailyTrend,
    debtAgg,
    surplusCount,
    settledCount,
  ] = await Promise.all([
    prisma.studio.findMany({
      where: {
        isActive: true,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        address: true,
        radiusMeters: true,
      },
    }),
    prisma.attendanceRecord.groupBy({
      by: ["status"],
      where: {
        attendanceDate: { gte: monthStart, lt: monthEnd },
      },
      _count: { _all: true },
    }),
    prisma.attendanceRecord.count({
      where: {
        attendanceDate: { gte: monthStart, lt: monthEnd },
        locationValidationStatus: "OUTSIDE_RADIUS",
      },
    }),
    prisma.request.count({
      where: {
        status: "PENDING",
      },
    }),
    prisma.attendanceRecord.findMany({
      take: 100,
      where: {
        attendanceDate: todayDate,
      },
      orderBy: [{ checkInAt: "desc" }, { createdAt: "desc" }],
      include: {
        user: {
          select: {
            name: true,
            email: true,
            role: true,
          },
        },
        ownerStudio: {
          select: {
            name: true,
          },
        },
        locationStudio: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.picketSchedule.findMany({
      where: {
        picketDate: todayDate,
      },
      include: {
        user: {
          select: {
            name: true,
          },
        },
        studio: {
          select: {
            name: true,
          },
        },
      },
    }),
    getRawDailyTrendAllStudios(trendStart),
    prisma.user.aggregate({
      where: { role: { not: "SUPER_ADMIN" }, accountStatus: "ACTIVE", workDayBalance: { lt: 0 } },
      _count: { _all: true },
      _sum: { workDayBalance: true },
    }),
    prisma.user.count({
      where: { role: { not: "SUPER_ADMIN" }, accountStatus: "ACTIVE", workDayBalance: { gt: 0 } },
    }),
    prisma.user.count({
      where: { role: { not: "SUPER_ADMIN" }, accountStatus: "ACTIVE", workDayBalance: 0 },
    }),
  ]);

  const workDayBalanceSummary = {
    debt: debtAgg._count._all,
    surplus: surplusCount,
    settled: settledCount,
    totalDebtDays: Math.abs(debtAgg._sum.workDayBalance ?? 0),
  };

  const dailyTrend = await buildDailyTrend(rawDailyTrend);

  const studioRows = await getStudioRowsWithStats(studios, monthStart, monthEnd);

  const dailySignals = await getDailySignals({
    id: "super-admin",
    role: "SUPER_ADMIN",
  });

  return {
    attendanceSummary: summarizeAttendanceStatuses(attendanceGroups),
    outsideRadiusThisMonth,
    pendingRequests,
    recentAttendance,
    studioRows,
    picketToday,
    dailyTrend,
    workDayBalanceSummary,
    dailySignals,
    monthLabel: formatMonthLabel(month),
  };
}
