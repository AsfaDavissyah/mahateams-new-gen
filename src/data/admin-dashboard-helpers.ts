import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/infra/prisma";
import { getIndonesianHolidays } from "@/lib/calendar/calendar";

export type DailyTrendPoint = {
  date: string;
  dateLabel: string;
  onTime: number;
  late: number;
  count: number;
};

/** Trend harian 90 hari dari groupBy attendance. */
export async function getRawDailyTrend(
  studioFilter: Prisma.AttendanceRecordWhereInput,
  trendStart: Date
) {
  return prisma.attendanceRecord.groupBy({
    by: ["attendanceDate", "status"],
    where: {
      ...studioFilter,
      attendanceDate: { gte: trendStart },
    },
    _count: { _all: true },
    orderBy: { attendanceDate: "asc" },
  });
}

/** Pending request + correction list untuk approval cards admin. */
export async function getAdminPendingLists(
  userFilter: Prisma.UserWhereInput
) {
  const [pendingRequestList, pendingCorrectionList] = await Promise.all([
    prisma.request.findMany({
      where: {
        status: "PENDING",
        user: userFilter,
      },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.attendanceCorrection.findMany({
      where: {
        status: "PENDING",
        attendanceRecord: {
          user: userFilter,
        },
      },
      include: {
        requestedBy: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return { pendingRequestList, pendingCorrectionList };
}

/** Picket hari ini untuk studio admin. */
export async function getPicketToday(
  defaultStudioId: string | null,
  todayDate: Date
) {
  return prisma.picketSchedule.findMany({
    where: {
      studioId: defaultStudioId ?? "__none__",
      picketDate: todayDate,
    },
    include: {
      user: { select: { name: true } },
      studio: { select: { name: true } },
    },
  });
}

/** Record attendance hari ini untuk seluruh studio (tabel live admin). */
export async function getStudioTodayAttendance(
  studioFilter: Prisma.AttendanceRecordWhereInput,
  todayDate: Date
) {
  return prisma.attendanceRecord.findMany({
    where: {
      ...studioFilter,
      attendanceDate: todayDate,
    },
    orderBy: [{ checkInAt: "desc" }, { createdAt: "desc" }],
    include: {
      user: { select: { name: true, email: true } },
      ownerStudio: { select: { name: true } },
      locationStudio: { select: { name: true } },
    },
  });
}

/** Kalender bulanan admin: events + holidays. */
export async function getAdminMonthlyCalendar(
  defaultStudioId: string | null,
  monthStart: Date,
  monthEnd: Date,
  year: number
) {
  const [calendarEvents, apiHolidays] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: {
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
        OR: [
          { studioId: null },
          { studioId: defaultStudioId ?? "__none__" },
        ],
      },
      select: {
        id: true,
        title: true,
        type: true,
        startDate: true,
        endDate: true,
      },
    }),
    getIndonesianHolidays(year),
  ]);

  return { calendarEvents, apiHolidays };
}

/** Jadwal personal bulanan admin (lite). */
export async function getAdminMonthlyAttendance(
  userId: string,
  monthStart: Date,
  monthEnd: Date
) {
  return prisma.attendanceRecord.findMany({
    where: {
      userId,
      attendanceDate: { gte: monthStart, lte: monthEnd },
    },
    select: {
      attendanceDate: true,
      status: true,
      isManualCorrection: true,
      workMode: true,
    },
  });
}
