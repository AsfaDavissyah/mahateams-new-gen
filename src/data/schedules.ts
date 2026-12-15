import "server-only";

import { prisma } from "@/lib/infra/prisma";

/** Jadwal kerja personal sebulan + jadwal hari tertentu. */
export async function getMonthlyPersonalSchedules(
  userId: string,
  start: Date,
  end: Date
) {
  return prisma.personalWorkSchedule.findMany({
    where: {
      userId,
      workDate: { gte: start, lte: end },
    },
    orderBy: { workDate: "asc" },
    include: {
      studio: { select: { name: true } },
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
    select: { workMode: true, note: true },
  });
}

/** Record work journal bulanan (WFH+WFO) untuk satu user. */
export async function getMonthlyWorkJournal(
  userId: string,
  monthStart: Date,
  monthEnd: Date
) {
  return prisma.attendanceRecord.findMany({
    where: {
      userId,
      workMode: { in: ["WFH", "WFO"] },
      attendanceDate: { gte: monthStart, lte: monthEnd },
    },
    orderBy: { attendanceDate: "desc" },
    include: {
      ownerStudio: { select: { name: true } },
    },
  });
}
