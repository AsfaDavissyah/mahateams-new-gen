import "server-only";

import { prisma } from "@/lib/infra/prisma";
import type { DailyTrendPoint } from "@/data/admin-dashboard-helpers";

/** Trend harian 90 hari (semua studio, super admin). */
export async function getRawDailyTrendAllStudios(trendStart: Date) {
  return prisma.attendanceRecord.groupBy({
    by: ["attendanceDate", "status"],
    where: {
      attendanceDate: { gte: trendStart },
    },
    _count: { _all: true },
    orderBy: { attendanceDate: "asc" },
  });
}

/** Build 90-hari trend points dari raw groupBy rows. */
export async function buildDailyTrend(
  rawDailyTrend: Array<{
    attendanceDate: Date;
    status: string;
    _count: { _all: number };
  }>
): Promise<DailyTrendPoint[]> {
  const dailyTrend: DailyTrendPoint[] = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);

    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const targetDateStr = `${yyyy}-${mm}-${dd}`;

    const matches = rawDailyTrend.filter((t) => {
      const recDate = new Date(t.attendanceDate);
      const rYyyy = recDate.getUTCFullYear();
      const rMm = String(recDate.getUTCMonth() + 1).padStart(2, "0");
      const rDd = String(recDate.getUTCDate()).padStart(2, "0");
      return `${rYyyy}-${rMm}-${rDd}` === targetDateStr;
    });

    const onTimeCount = matches
      .filter((m) => m.status === "ON_TIME" || m.status === "PRESENT" || m.status === "DISPENSATION" || m.status === "WFH")
      .reduce((acc, curr) => acc + curr._count._all, 0);

    const lateCount = matches
      .filter((m) => m.status === "LATE")
      .reduce((acc, curr) => acc + curr._count._all, 0);

    const totalCount = matches.reduce((acc, curr) => acc + curr._count._all, 0);

    const dateLabel = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
    }).format(d);

    dailyTrend.push({
      date: targetDateStr,
      dateLabel,
      onTime: onTimeCount,
      late: lateCount,
      count: totalCount,
    });
  }
  return dailyTrend;
}

/** Jadwal personal bulanan admin (lite). */
export async function getAdminMonthlySchedules(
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

/** Policy studio aktif (check-in/out) untuk dashboard admin. */
export async function getAdminStudioPolicy(defaultStudioId: string | null) {
  if (!defaultStudioId) return Promise.resolve(null);
  return prisma.attendancePolicy.findFirst({
    where: {
      studioId: defaultStudioId,
      isActive: true,
    },
    orderBy: { createdAt: "desc" },
    select: {
      checkInTime: true,
      checkOutTime: true,
    },
  });
}
