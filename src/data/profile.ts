import "server-only";

import { unstable_cache } from "next/cache";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import {
  type AttendanceSummary,
  formatMonthLabel,
  getMonthRange,
  normalizeReportMonth,
  summarizeAttendanceStatuses,
} from "@/lib/attendance/attendance-report";
import { CACHE_TAGS } from "@/lib/infra/cache-tags";
import { prisma } from "@/lib/infra/prisma";

export type ProfileRecentAttendanceItem = {
  id: string;
  attendanceDate: string;
  status: string;
  workMode: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  lateMinutes: number;
};

export type ProfilePageData = {
  monthKey: string;
  monthLabel: string;
  monthlySummary: AttendanceSummary;
  allTimeSummary: AttendanceSummary;
  recentAttendance: ProfileRecentAttendanceItem[];
  annualLeaveBalance: number;
  workDayBalance: number;
  calendarData: Awaited<ReturnType<typeof getPersonalWorkCalendarMonthData>>;
};

async function fetchProfileStatsAndRecent(
  userId: string,
  monthKey: string,
) {
  return unstable_cache(
    async () => {
      const { start, endExclusive } = getMonthRange(monthKey);
      const [monthlyGroups, allTimeGroups, recentRows, userBalances] = await Promise.all([
        prisma.attendanceRecord.groupBy({
          by: ["status"],
          where: {
            userId,
            attendanceDate: { gte: start, lt: endExclusive },
          },
          _count: { _all: true },
        }),
        prisma.attendanceRecord.groupBy({
          by: ["status"],
          where: { userId },
          _count: { _all: true },
        }),
        prisma.attendanceRecord.findMany({
          where: { userId },
          orderBy: [{ attendanceDate: "desc" }],
          take: 5,
          select: {
            id: true,
            attendanceDate: true,
            status: true,
            workMode: true,
            checkInAt: true,
            checkOutAt: true,
            lateMinutes: true,
          },
        }),
        prisma.user.findUnique({
          where: { id: userId },
          select: { annualLeaveBalance: true, workDayBalance: true },
        }),
      ]);

      return {
        monthlySummary: summarizeAttendanceStatuses(monthlyGroups),
        allTimeSummary: summarizeAttendanceStatuses(allTimeGroups),
        recentAttendance: recentRows.map((row) => ({
          id: row.id,
          attendanceDate: row.attendanceDate.toISOString(),
          status: row.status,
          workMode: row.workMode,
          checkInAt: row.checkInAt ? row.checkInAt.toISOString() : null,
          checkOutAt: row.checkOutAt ? row.checkOutAt.toISOString() : null,
          lateMinutes: row.lateMinutes,
        })),
        annualLeaveBalance: userBalances?.annualLeaveBalance ?? 12,
        workDayBalance: userBalances?.workDayBalance ?? 0,
      };
    },
    ["profile-stats-recent", userId, monthKey],
    {
      tags: [CACHE_TAGS.userSession(userId), CACHE_TAGS.userSessions],
      revalidate: 60,
    },
  )();
}

/** Cached monthly attendance summary for /profile and dashboard month switching. */
export async function getProfileMonthlySummary(
  userId: string,
  requestedMonthKey: string,
): Promise<{
  monthKey: string;
  monthLabel: string;
  summary: AttendanceSummary;
  lateMakeupMinutes: number;
}> {
  const monthKey = normalizeReportMonth(requestedMonthKey);
  const { summary, lateMakeupMinutes } = await unstable_cache(
    async () => {
      const { start, endExclusive } = getMonthRange(monthKey);
      const [groups, lateAgg] = await Promise.all([
        prisma.attendanceRecord.groupBy({
          by: ["status"],
          where: { userId, attendanceDate: { gte: start, lt: endExclusive } },
          _count: { _all: true },
        }),
        prisma.attendanceRecord.aggregate({
          where: { userId, attendanceDate: { gte: start, lt: endExclusive } },
          _sum: { lateMinutes: true },
        }),
      ]);
      return {
        summary: summarizeAttendanceStatuses(groups),
        lateMakeupMinutes: lateAgg._sum.lateMinutes ?? 0,
      };
    },
    ["profile-month-summary", userId, monthKey],
    { tags: [CACHE_TAGS.userSession(userId), CACHE_TAGS.userSessions], revalidate: 60 },
  )();

  return { monthKey, monthLabel: formatMonthLabel(monthKey), summary, lateMakeupMinutes };
}

/** Parallel cached data loader for /profile. */
export async function getProfilePageData(
  userId: string,
  defaultStudioId: string | null,
  requestedMonthKey?: string,
): Promise<ProfilePageData> {
  const monthKey = normalizeReportMonth(requestedMonthKey);

  const [statsAndRecent, calendarData] = await Promise.all([
    fetchProfileStatsAndRecent(userId, monthKey),
    getPersonalWorkCalendarMonthData(userId, defaultStudioId, monthKey),
  ]);

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey),
    ...statsAndRecent,
    calendarData,
  };
}
