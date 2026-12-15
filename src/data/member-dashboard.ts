import "server-only";

import { prisma } from "@/lib/infra/prisma";
import { getTodayPersonalSchedule } from "@/data/schedules";
import { hasActiveQrCredential } from "@/data/attendance";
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
import { getMemberMonthlyView } from "@/data/monthly-view";
import { serializeMissedCheckoutPrompt } from "@/lib/attendance/missed-checkout";
import { findUnresolvedMissedCheckoutRecord } from "@/lib/attendance/missed-checkout-notify";

export { parseMonthKey };

/** Data lengkap dashboard member (query aggregate semua kartu). */
export async function getMemberDashboardData(
  userId: string,
  selectedMonthKey?: string
) {
  const reportMonth = normalizeReportMonth(selectedMonthKey);
  const { start, endExclusive } = getMonthRange(reportMonth);

  const month = parseMonthKey(selectedMonthKey);
  const monthStart = dateOnly(new Date(month.year, month.monthIndex, 1));
  const monthEnd = dateOnly(new Date(month.year, month.monthIndex + 1, 0));

  const todayKey = getJakartaDateKey();
  const todayDate = dateOnlyFromKey(todayKey);

  const userObj = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      defaultStudioId: true,
      workDayBalance: true,
      picketDay: true,
      annualLeaveBalance: true,
      memberStatus: true,
      notes: true,
      placements: {
        where: { status: "ACTIVE" },
        select: { studioId: true },
      },
    },
  });

  const activePlacement = userObj?.placements?.[0];
  const activeStudioId = activePlacement?.studioId ?? userObj?.defaultStudioId;

  const dailySignals = userObj
    ? await getDailySignals({
        id: userId,
        role: userObj.role,
        defaultStudioId: userObj.defaultStudioId,
        activeStudioId,
      })
    : {
        birthdays: [],
        moodSummary: { totalCheckedIn: 0, sharedMoodCount: 0, mostCommonMood: null },
        events: [],
        internExpirations: [],
      };

  const [
    groups,
    recentAttendance,
    personalSchedules,
    qrCredential,
    todayRecord,
    todaySchedule,
    internProfile,
    lateMinutesSum,
    announcements,
    monthlyView,
    attendancePolicy,
    unresolvedMissedRecord,
  ] = await Promise.all([
    prisma.attendanceRecord.groupBy({
      by: ["status"],
      where: {
        userId,
        attendanceDate: { gte: start, lt: endExclusive },
      },
      _count: { _all: true },
    }),
    prisma.attendanceRecord.findMany({
      take: 8,
      where: { userId },
      orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
      include: {
        ownerStudio: { select: { name: true } },
        locationStudio: { select: { name: true } },
      },
    }),
    getMonthlyPersonalSchedulesLite(userId, monthStart, monthEnd),
    hasActiveQrCredential(userId),
    prisma.attendanceRecord.findUnique({
      where: {
        userId_attendanceDate: { userId, attendanceDate: todayDate },
      },
      select: {
        checkInAt: true,
        checkOutAt: true,
        status: true,
        workMode: true,
        wfhPlan: true,
        wfhReport: true,
      },
    }),
    getTodayPersonalSchedule(userId, todayDate),
    prisma.internProfile.findUnique({
      where: { userId },
      include: {
        mentor: { select: { name: true, email: true } },
      },
    }),
    prisma.attendanceRecord.aggregate({
      where: {
        userId,
        attendanceDate: { gte: start, lt: endExclusive },
      },
      _sum: { lateMinutes: true },
    }),
    getActiveAnnouncements(userObj?.defaultStudioId ?? null),
    getMemberMonthlyView(userId, userObj?.defaultStudioId ?? null, monthStart, monthEnd, month.year),
    userObj?.defaultStudioId
      ? prisma.attendancePolicy.findFirst({
          where: {
            studioId: userObj.defaultStudioId,
            isActive: true,
          },
          orderBy: { createdAt: "desc" },
          select: {
            checkInTime: true,
            checkOutTime: true,
          },
        })
      : Promise.resolve(null),
    findUnresolvedMissedCheckoutRecord(userId, todayDate),
  ]);

  return {
    summary: summarizeAttendanceStatuses(groups),
    recentAttendance,
    personalSchedules,
    qrCredential,
    todayRecord,
    todaySchedule,
    internProfile,
    lateMakeupMinutes: lateMinutesSum._sum.lateMinutes ?? 0,
    workDayBalance: userObj?.workDayBalance ?? 0,
    annualLeaveBalance: userObj?.annualLeaveBalance ?? 12,
    memberStatus: userObj?.memberStatus ?? "TEAM",
    picketDay: userObj?.picketDay ?? null,
    notes: userObj?.notes ?? null,
    announcements,
    monthlyAttendance: monthlyView.monthlyAttendance,
    picketCalendar: monthlyView.picketCalendar,
    calendarEvents: monthlyView.calendarEvents,
    apiHolidays: monthlyView.apiHolidays,
    attendancePolicy,
    unresolvedMissedCheckout: todayRecord?.checkInAt
      ? null
      : serializeMissedCheckoutPrompt(unresolvedMissedRecord, attendancePolicy),
    monthLabel: formatMonthLabel(reportMonth),
    selectedMonth: month,
    dailySignals,
  };
}

/** Jadwal personal lite (tanpa include studio). */
function getMonthlyPersonalSchedulesLite(
  userId: string,
  monthStart: Date,
  monthEnd: Date
) {
  return prisma.personalWorkSchedule.findMany({
    where: {
      userId,
      workDate: { gte: monthStart, lte: monthEnd },
    },
    select: {
      workDate: true,
      workMode: true,
      note: true,
    },
  });
}
