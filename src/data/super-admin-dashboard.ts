import "server-only";

import { prisma } from "@/lib/prisma";
import {
  formatMonthLabel,
  getMonthRange,
  normalizeReportMonth,
  summarizeAttendanceStatuses,
} from "@/lib/attendance-report";
import { getJakartaDateKey, dateOnlyFromKey } from "@/lib/attendance-time";
import { getDailySignals } from "@/lib/daily-signals";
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
    workDayBalanceUsers,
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
    prisma.user.findMany({
      where: {
        role: { not: "SUPER_ADMIN" },
        accountStatus: "ACTIVE",
      },
      select: {
        workDayBalance: true,
      },
    }),
  ]);

  const workDayBalanceSummary = {
    debt: workDayBalanceUsers.filter((user) => user.workDayBalance < 0).length,
    surplus: workDayBalanceUsers.filter((user) => user.workDayBalance > 0).length,
    settled: workDayBalanceUsers.filter((user) => user.workDayBalance === 0).length,
    totalDebtDays: workDayBalanceUsers.reduce(
      (total, user) => total + (user.workDayBalance < 0 ? Math.abs(user.workDayBalance) : 0),
      0
    ),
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
