import { requireUser } from "@/lib/auth";
import { getMaxCorrectionDays } from "@/lib/default-help-rules";
import { getPersonalAttendanceHistory } from "@/data/attendance-history";
import { RiwayatPresensiClient } from "./riwayat-presensi-table-client";
import { PageHeader } from "@/components/shared/page-header";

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
  const currentUser = await requireUser();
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

  const { records, stats } = await getPersonalAttendanceHistory(
    currentUser.id,
    monthStart,
    nextMonthStart
  );

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthStart);

  return (
    <>
      <PageHeader badge="Personal History" title="Attendance History" description={`Monthly attendance logs and presence insights for ${currentUser.name}.`} />
      <RiwayatPresensiClient
        records={records}
        stats={{ ...stats, workDayBalance: currentUser.workDayBalance }}
        selectedMonthKey={selectedMonthKey}
        monthLabel={monthLabel}
        maxCorrectionDays={maxCorrectionDays}
        userName={currentUser.name}
      />
    </>
  );
}
