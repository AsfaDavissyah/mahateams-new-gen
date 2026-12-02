"use server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  parseMonthKey,
  getCalendarDays,
  formatMonthLabel,
  formatDateKey,
  getIndonesianHolidays,
  IndonesianHoliday,
} from "@/lib/calendar";

export type PersonalCalendarMonthData = {
  monthKey: string;
  monthLabel: string;
  year: number;
  monthIndex: number;
  leadingBlankDays: number;
  days: {
    dateKey: string;
    dayNumber: number;
  }[];
  schedules: {
    workDateKey: string;
    workMode: string;
    note: string | null;
  }[];
  attendanceRecords: {
    attendanceDateKey: string;
    status: string;
    workMode: string;
    isManualCorrection: boolean;
  }[];
  calendarEvents: {
    id: string;
    title: string;
    type: string;
    startDate: string;
    endDate: string;
  }[];
  apiHolidays: IndonesianHoliday[];
  picketDays: string[];
  weeklyOffDays: number[];
  weeklyOptionalDays: number[];
};

export async function fetchPersonalWorkCalendarMonthAction({
  monthKey: requestedMonthKey,
}: {
  monthKey: string;
}): Promise<PersonalCalendarMonthData> {
  const currentUser = await requireUser();
  const month = parseMonthKey(requestedMonthKey);

  const monthStart = new Date(Date.UTC(month.year, month.monthIndex, 1));
  const monthEnd = new Date(Date.UTC(month.year, month.monthIndex + 1, 0, 23, 59, 59, 999));
  const { leadingBlankDays, days } = getCalendarDays(month.year, month.monthIndex);

  const defaultStudioId = currentUser.defaultStudioId;

  const [
    personalSchedules,
    monthlyAttendance,
    calendarEvents,
    apiHolidays,
    picketSchedules,
    weeklyRules,
  ] = await Promise.all([
    prisma.personalWorkSchedule.findMany({
      where: {
        userId: currentUser.id,
        workDate: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      select: {
        workDate: true,
        workMode: true,
        note: true,
      },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        userId: currentUser.id,
        attendanceDate: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      select: {
        attendanceDate: true,
        status: true,
        isManualCorrection: true,
        workMode: true,
      },
    }),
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
    getIndonesianHolidays(month.year),
    prisma.picketSchedule.findMany({
      where: {
        userId: currentUser.id,
        picketDate: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
      select: {
        picketDate: true,
      },
    }),
    defaultStudioId
      ? prisma.weeklyWorkRule.findMany({
          where: { studioId: defaultStudioId },
          select: { dayOfWeek: true, isWorkday: true, isOptional: true },
        })
      : Promise.resolve([]),
  ]);

  const weeklyOffDays: number[] = [];
  const weeklyOptionalDays: number[] = [];
  for (const rule of weeklyRules) {
    const jsDay = rule.dayOfWeek === 7 ? 0 : rule.dayOfWeek;
    if (!rule.isWorkday) {
      weeklyOffDays.push(jsDay);
    } else if (rule.isOptional) {
      weeklyOptionalDays.push(jsDay);
    }
  }

  const picketDays = picketSchedules.map((p) => formatDateKey(new Date(p.picketDate)));

  return {
    monthKey: month.monthKey,
    monthLabel: formatMonthLabel(month.year, month.monthIndex),
    year: month.year,
    monthIndex: month.monthIndex,
    leadingBlankDays,
    days: days.map((d) => ({
      dateKey: d.dateKey,
      dayNumber: d.dayNumber,
    })),
    schedules: personalSchedules.map((s) => ({
      workDateKey: formatDateKey(new Date(s.workDate)),
      workMode: s.workMode,
      note: s.note,
    })),
    attendanceRecords: monthlyAttendance.map((a) => ({
      attendanceDateKey: formatDateKey(new Date(a.attendanceDate)),
      status: a.status,
      workMode: a.workMode,
      isManualCorrection: a.isManualCorrection,
    })),
    calendarEvents: calendarEvents.map((e) => ({
      id: e.id,
      title: e.title,
      type: e.type,
      startDate: e.startDate.toISOString(),
      endDate: e.endDate.toISOString(),
    })),
    apiHolidays,
    picketDays,
    weeklyOffDays,
    weeklyOptionalDays,
  };
}
