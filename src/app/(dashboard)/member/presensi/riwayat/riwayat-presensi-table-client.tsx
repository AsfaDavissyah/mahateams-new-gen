"use client";

import { useMemo, useState, useTransition } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, getDay, startOfMonth, subMonths } from "date-fns";
import { cn } from "@/lib/infra/utils";
import { fetchMonthlyAttendanceAction } from "./actions";
import {
  type AttendanceRecordItem,
  type MonthlyStats,
  filterRiwayatRecords,
  getIsoDateKey,
} from "./_components/riwayat-helpers";
import { RiwayatKpiStrip } from "./_components/riwayat-kpi-strip";
import { RiwayatFilters } from "./_components/riwayat-filters";
import { RiwayatTable } from "./_components/riwayat-table";
import { RiwayatCalendar } from "./_components/riwayat-calendar";
import { RiwayatDetailSheet } from "./_components/riwayat-detail-sheet";

export type { AttendanceRecordItem, MonthlyStats };

type Props = {
  records: AttendanceRecordItem[];
  stats: MonthlyStats;
  selectedMonthKey: string;
  monthLabel: string;
  maxCorrectionDays?: number;
  userName?: string;
};

export function RiwayatPresensiClient({
  records: initialRecords,
  stats: initialStats,
  selectedMonthKey: initialMonthKey,
  monthLabel: initialMonthLabel,
  maxCorrectionDays = 14,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [selectedMonthKey, setSelectedMonthKey] = useState(initialMonthKey);
  const [dataCache, setDataCache] = useState<
    Record<string, { records: AttendanceRecordItem[]; stats: MonthlyStats; monthLabel: string }>
  >({
    [initialMonthKey]: { records: initialRecords, stats: initialStats, monthLabel: initialMonthLabel },
  });

  const activeData = dataCache[selectedMonthKey] ?? {
    records: initialRecords,
    stats: initialStats,
    monthLabel: initialMonthLabel,
  };
  const { records, stats, monthLabel } = activeData;

  const [viewMode, setViewMode] = useState<"table" | "calendar">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecordItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentMonthDate = useMemo(() => {
    const [year, month] = selectedMonthKey.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, 1));
  }, [selectedMonthKey]);

  const [pickerYear, setPickerYear] = useState<number>(currentMonthDate.getUTCFullYear());

  const prevMonthKey = useMemo(() => {
    const prev = subMonths(currentMonthDate, 1);
    return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentMonthDate]);

  const nextMonthKey = useMemo(() => {
    const next = addMonths(currentMonthDate, 1);
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentMonthDate]);

  const handleSwitchMonth = (targetMonthKey: string) => {
    if (targetMonthKey === selectedMonthKey) return;
    if (dataCache[targetMonthKey]) {
      setSelectedMonthKey(targetMonthKey);
      return;
    }
    startTransition(async () => {
      try {
        const result = await fetchMonthlyAttendanceAction(targetMonthKey);
        setDataCache((prev) => ({ ...prev, [targetMonthKey]: result }));
        setSelectedMonthKey(targetMonthKey);
      } catch (err) {
        console.error("Failed to fetch monthly records:", err);
      }
    });
  };

  const recordsByDateKey = useMemo(() => {
    const map = new Map<string, AttendanceRecordItem>();
    for (const r of records) map.set(getIsoDateKey(r.attendanceDate), r);
    return map;
  }, [records]);

  const calendarDays = useMemo(
    () => eachDayOfInterval({ start: startOfMonth(currentMonthDate), end: endOfMonth(currentMonthDate) }),
    [currentMonthDate]
  );
  const startDayOffset = useMemo(() => getDay(startOfMonth(currentMonthDate)), [currentMonthDate]);
  const filteredRecords = useMemo(
    () => filterRiwayatRecords(records, statusFilter, searchQuery),
    [records, statusFilter, searchQuery]
  );

  const handleOpenDetail = (record: AttendanceRecordItem) => {
    setSelectedRecord(record);
    setDrawerOpen(true);
  };

  return (
    <div className={cn("space-y-6 w-full max-w-full transition-opacity duration-200", isPending && "opacity-60")}>
      <RiwayatKpiStrip stats={stats} isPending={isPending} />

      <RiwayatFilters
        selectedMonthKey={selectedMonthKey}
        monthLabel={monthLabel}
        prevMonthKey={prevMonthKey}
        nextMonthKey={nextMonthKey}
        pickerYear={pickerYear}
        onPickerYearChange={setPickerYear}
        onSwitchMonth={handleSwitchMonth}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalCount={records.length}
        stats={stats}
        isPending={isPending}
        onPrint={() => window.print()}
      />

      {viewMode === "table" ? (
        <RiwayatTable
          records={filteredRecords}
          monthLabel={monthLabel}
          maxCorrectionDays={maxCorrectionDays}
          onSelectRecord={handleOpenDetail}
        />
      ) : (
        <RiwayatCalendar
          calendarDays={calendarDays}
          startDayOffset={startDayOffset}
          recordsByDateKey={recordsByDateKey}
          onSelectRecord={handleOpenDetail}
        />
      )}

      <RiwayatDetailSheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        record={selectedRecord}
        maxCorrectionDays={maxCorrectionDays}
      />
    </div>
  );
}
