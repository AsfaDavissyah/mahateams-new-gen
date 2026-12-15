import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/infra/prisma";
import { getTodayPersonalSchedule } from "@/data/schedules";
import { getActiveQrCredentialDetail } from "@/data/attendance";
import { getActiveAnnouncements } from "@/data/announcements";
import { dateOnly, parseMonthKey } from "@/lib/calendar/calendar";
import {
  formatMonthLabel,
  getMonthRange,
  normalizeReportMonth,
  summarizeAttendanceStatuses,
} from "@/lib/attendance/attendance-report";
import { getJakartaDateKey, dateOnlyFromKey } from "@/lib/attendance/attendance-time";
import { getDailySignals } from "@/lib/signals/daily-signals";
import { serializeMissedCheckoutPrompt } from "@/lib/attendance/missed-checkout";
import { findUnresolvedMissedCheckoutRecord } from "@/lib/attendance/missed-checkout-notify";
import {
  getRawDailyTrend,
  getAdminPendingLists,
  getPicketToday,
  getStudioTodayAttendance,
  getAdminMonthlyCalendar,
  getAdminMonthlyAttendance,
} from "@/data/admin-dashboard-helpers";
import {
  buildDailyTrend,
  getAdminMonthlySchedules,
  getAdminStudioPolicy,
} from "@/data/admin-dashboard-trend";

export { parseMonthKey };

/** Data lengkap dashboard admin (studio scope). */
export async function getAdminDashboardData(
  userId: string,
  defaultStudioId: string | null,
  selectedMonthKey?: string
) {
  const reportMonth = normalizeReportMonth(selectedMonthKey);
  const { start, endExclusive } = getMonthRange(reportMonth);
  const studioFilter: Prisma.AttendanceRecordWhereInput = defaultStudioId
    ? { OR: [{ ownerStudioId: defaultStudioId }, { locationStudioId: defaultStudioId }] }
    : {};
  const userFilter: Prisma.UserWhereInput = defaultStudioId
    ? {
        role: { notIn: ["ADMIN", "SUPER_ADMIN"] },
        OR: [
          { placements: { some: { studioId: defaultStudioId, status: "ACTIVE" } } },
          { defaultStudioId, placements: { none: { status: "ACTIVE" } } },
        ],
      }
    : {};

  const month = parseMonthKey(selectedMonthKey);
  const monthStart = dateOnly(new Date(month.year, month.monthIndex, 1));
  const monthEnd = dateOnly(new Date(month.year, month.monthIndex + 1, 0));

  const todayKey = getJakartaDateKey();
  const todayDate = dateOnlyFromKey(todayKey);

  // Last 90 days for daily trend chart
  const trendStart = new Date();
  trendStart.setDate(trendStart.getDate() - 89);
  trendStart.setHours(0, 0, 0, 0);

  const [
    studio,
    activeMembers,
    personalBalance,
    groups,
    personalGroups,
    pendingRequests,
    recentAttendance,
    picketToday,
    personalSchedules,
    qrCredential,
    todayRecord,
    todaySchedule,
    rawDailyTrend,
    pendingLists,
    studioMembers,
    monthlyCalendar,
    attendancePolicy,
    monthlyAttendance,
    activeAnnouncements,
    unresolvedMissedRecord,
  ] = await Promise.all([
    prisma.studio.findUnique({
      where: { id: defaultStudioId ?? "__none__" },
      select: { name: true, address: true },
    }),
    prisma.user.count({
      where: {
        ...userFilter,
        accountStatus: "ACTIVE",
      },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { workDayBalance: true, annualLeaveBalance: true },
    }),
    prisma.attendanceRecord.groupBy({
      by: ["status"],
      where: {
        ...studioFilter,
        attendanceDate: { gte: start, lt: endExclusive },
      },
      _count: { _all: true },
    }),
    prisma.attendanceRecord.groupBy({
      by: ["status"],
      where: {
        userId,
        attendanceDate: { gte: start, lt: endExclusive },
      },
      _count: { _all: true },
    }),
    prisma.request.count({
      where: {
        status: "PENDING",
        user: userFilter,
      },
    }),
    getStudioTodayAttendance(studioFilter, todayDate),
    getPicketToday(defaultStudioId, todayDate),
    getAdminMonthlySchedules(userId, monthStart, monthEnd),
    getActiveQrCredentialDetail(userId),
    prisma.attendanceRecord.findUnique({
      where: { userId_attendanceDate: { userId, attendanceDate: todayDate } },
      select: { checkInAt: true, checkOutAt: true, status: true, workMode: true, wfhPlan: true, wfhReport: true },
    }),
    getTodayPersonalSchedule(userId, todayDate),
    getRawDailyTrend(studioFilter, trendStart),
    getAdminPendingLists(userFilter),
    prisma.user.findMany({
      where: {
        ...userFilter,
        accountStatus: "ACTIVE",
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: "asc" },
    }),
    getAdminMonthlyCalendar(defaultStudioId, monthStart, monthEnd, month.year),
    getAdminStudioPolicy(defaultStudioId),
    getAdminMonthlyAttendance(userId, monthStart, monthEnd),
    getActiveAnnouncements(defaultStudioId),
    findUnresolvedMissedCheckoutRecord(userId, todayDate),
  ]);

  const dailyTrend = await buildDailyTrend(rawDailyTrend);

  const dailySignals = await getDailySignals({
    id: userId,
    role: "ADMIN",
    defaultStudioId,
    activeStudioId: defaultStudioId,
  });

  return {
    studio,
    activeMembers,
    dailySignals,
    personalWorkDayBalance: personalBalance?.workDayBalance ?? 0,
    personalAnnualLeaveBalance: personalBalance?.annualLeaveBalance ?? 0,
    summary: summarizeAttendanceStatuses(groups),
    personalSummary: summarizeAttendanceStatuses(personalGroups),
    pendingRequests,
    recentAttendance,
    picketToday,
    personalSchedules,
    qrCredential,
    todayRecord,
    todaySchedule,
    dailyTrend,
    pendingRequestList: pendingLists.pendingRequestList,
    pendingCorrectionList: pendingLists.pendingCorrectionList,
    studioMembers,
    calendarEvents: monthlyCalendar.calendarEvents,
    apiHolidays: monthlyCalendar.apiHolidays,
    attendancePolicy,
    unresolvedMissedCheckout: todayRecord?.checkInAt
      ? null
      : serializeMissedCheckoutPrompt(unresolvedMissedRecord, attendancePolicy),
    monthlyAttendance,
    activeAnnouncements,
    monthLabel: formatMonthLabel(reportMonth),
    selectedMonth: month,
  };
}
