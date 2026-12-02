import { DashboardShell } from "@/components/dashboard-shell";
import { requireAnyRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMaxCorrectionDays } from "@/lib/default-help-rules";
import { RiwayatPresensiClient } from "./riwayat-presensi-table-client";

export const dynamic = "force-dynamic";

const JAKARTA_TIME_ZONE = "Asia/Jakarta";

function getJakartaYearMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
  };
}

export default async function PersonalAttendanceHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);
  const maxCorrectionDays = await getMaxCorrectionDays();
  const params = await searchParams;

  const currentJakartaYM = getJakartaYearMonth();
  let selectedYear = currentJakartaYM.year;
  let selectedMonth = currentJakartaYM.month;

  if (params.month && /^\d{4}-\d{2}$/.test(params.month)) {
    const [y, m] = params.month.split("-").map(Number);
    if (y >= 2020 && y <= 2035 && m >= 1 && m <= 12) {
      selectedYear = y;
      selectedMonth = m;
    }
  }

  const selectedMonthKey = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
  const monthStart = new Date(Date.UTC(selectedYear, selectedMonth - 1, 1));
  const nextMonthStart = new Date(Date.UTC(selectedYear, selectedMonth, 1));

  const monthFilter = {
    userId: currentUser.id,
    attendanceDate: { gte: monthStart, lt: nextMonthStart },
  };

  const [total, onTime, late, wfh, alpha, leave, lateSum, records] = await Promise.all([
    prisma.attendanceRecord.count({ where: monthFilter }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: { in: ["PRESENT", "ON_TIME", "DISPENSATION"] } },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: "LATE" },
    }),
    prisma.attendanceRecord.count({
      where: {
        ...monthFilter,
        OR: [{ status: "WFH" }, { workMode: "WFH" }],
      },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: "ALPHA" },
    }),
    prisma.attendanceRecord.count({
      where: { ...monthFilter, status: { in: ["SICK", "PERMISSION", "LEAVE"] } },
    }),
    prisma.attendanceRecord.aggregate({
      where: monthFilter,
      _sum: { lateMinutes: true, earlyCheckoutMinutes: true },
    }),
    prisma.attendanceRecord.findMany({
      where: monthFilter,
      orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        attendanceDate: true,
        workMode: true,
        status: true,
        checkInAt: true,
        checkOutAt: true,
        lateMinutes: true,
        earlyCheckoutMinutes: true,
        mood: true,
        moodNote: true,
        wfhPlan: true,
        wfhReport: true,
        isManualCorrection: true,
        extraWorkdayBalanceApplied: true,
        locationValidationStatus: true,
        distanceMeters: true,
        ownerStudio: { select: { id: true, name: true } },
        locationStudio: { select: { id: true, name: true } },
        corrections: {
          select: {
            id: true,
            status: true,
            newStatus: true,
            createdAt: true,
          },
        },
      },
    }),
  ]);

  const onTimeRate = total > 0 ? Math.round((onTime / total) * 100) : 100;
  const totalLateMinutes = lateSum._sum.lateMinutes ?? 0;
  const totalEarlyMinutes = lateSum._sum.earlyCheckoutMinutes ?? 0;

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthStart);

  return (
    <DashboardShell
      user={currentUser}
      currentPath="/member/presensi/riwayat"
      badge="Personal History"
      title="Attendance History"
      description={`Monthly attendance logs and presence insights for ${currentUser.name}.`}
    >
      <RiwayatPresensiClient
        records={records}
        stats={{
          total,
          onTime,
          late,
          wfh,
          alpha,
          leave,
          onTimeRate,
          totalLateMinutes,
          totalEarlyMinutes,
          workDayBalance: currentUser.workDayBalance,
        }}
        selectedMonthKey={selectedMonthKey}
        monthLabel={monthLabel}
        maxCorrectionDays={maxCorrectionDays}
        userName={currentUser.name}
      />
    </DashboardShell>
  );
}
