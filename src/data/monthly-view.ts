import "server-only";

import { prisma } from "@/lib/infra/prisma";
import { getIndonesianHolidays } from "@/lib/calendar/calendar";

/** Data kalender bulanan member: attendance, piket, event, holiday. */
export async function getMemberMonthlyView(
  userId: string,
  defaultStudioId: string | null,
  monthStart: Date,
  monthEnd: Date,
  year: number
) {
  const [monthlyAttendance, picketCalendar, calendarEvents, apiHolidays] =
    await Promise.all([
      prisma.attendanceRecord.findMany({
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
      }),
      prisma.picketSchedule.findMany({
        where: {
          userId,
          picketDate: { gte: monthStart, lte: monthEnd },
        },
        select: { picketDate: true, note: true },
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
      getIndonesianHolidays(year),
    ]);

  return { monthlyAttendance, picketCalendar, calendarEvents, apiHolidays };
}
