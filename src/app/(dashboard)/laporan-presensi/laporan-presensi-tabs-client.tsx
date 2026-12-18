"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Home, Search, X } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceDetailDialog, type DetailRecord } from "@/components/widgets/user-detail/user-detail-dialog";
import {
  buildEnrichedDetailRecord,
  defaultFromKey,
  defaultToKey,
  filterAndSortAttendanceRecords,
} from "./_components/laporan-tabs-helpers";
import { LaporanAttendanceTab } from "./_components/laporan-attendance-tab";
import { LaporanJournalsTab } from "./_components/laporan-journals-tab";

type Props = {
  records: DetailRecord[];
  statusColor: Record<string, string>;
  statusLabel: Record<string, string>;
  studios?: { id: string; name: string }[];
  isSuperAdmin?: boolean;
  initialFrom: string;
  initialTo: string;
  initialStatus: string;
  filterableStatuses: readonly string[];
};

const PAGE_SIZE = 25;

export function LaporanPresensiTabsClient({
  records,
  statusColor,
  statusLabel,
  studios = [],
  isSuperAdmin = false,
  initialFrom,
  initialTo,
  initialStatus,
  filterableStatuses,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [sortField, setSortField] = useState<string>("date");
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [studioFilter, setStudioFilter] = useState("ALL");
  const [attendancePage, setAttendancePage] = useState(1);
  const [journalPage, setJournalPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<DetailRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const updateRangeFilter = ({ from, to }: { from?: string; to?: string }) => {
    if (!from || !to) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", from);
    params.set("to", to);
    router.push(`/laporan-presensi?${params.toString()}`);
  };

  const updateStatusFilter = (newStatus: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", newStatus);
    router.push(`/laporan-presensi?${params.toString()}`);
  };

  const resetFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("from");
    params.delete("to");
    params.delete("fromMonth");
    params.delete("toMonth");
    params.delete("status");
    router.push(`/laporan-presensi?${params.toString()}`);
  };

  const hasActiveFilters =
    initialFrom !== defaultFromKey() || initialTo !== defaultToKey() || initialStatus !== "ALL";

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const studioTabs = useMemo(
    () => [{ value: "ALL", label: "All" }, ...studios.map((s) => ({ value: s.name, label: s.name.replace(" Studio", "") }))],
    [studios],
  );

  const sortedRecords = useMemo(
    () => filterAndSortAttendanceRecords(records, { studioFilter, searchQuery, sortField, sortAsc }),
    [records, studioFilter, searchQuery, sortField, sortAsc],
  );

  const attendanceTotalPages = Math.max(1, Math.ceil(sortedRecords.length / PAGE_SIZE));
  const paginatedAttendanceRecords = sortedRecords.slice(
    (Math.min(attendancePage, attendanceTotalPages) - 1) * PAGE_SIZE,
    Math.min(attendancePage, attendanceTotalPages) * PAGE_SIZE,
  );

  const journalRecords = sortedRecords.filter((r) => r.workMode === "WFH" || r.workMode === "WFO");
  const journalTotalPages = Math.max(1, Math.ceil(journalRecords.length / PAGE_SIZE));
  const paginatedJournalRecords = journalRecords.slice(
    (Math.min(journalPage, journalTotalPages) - 1) * PAGE_SIZE,
    Math.min(journalPage, journalTotalPages) * PAGE_SIZE,
  );

  const enrichedDetailRecord = useMemo(
    () => buildEnrichedDetailRecord(selectedRecordForDetail, records),
    [selectedRecordForDetail, records],
  );

  return (
    <div className="space-y-3 w-full">
      {isSuperAdmin && (
        <div className="flex w-fit max-w-full flex-wrap rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
          {studioTabs.map((studio) => (
            <button
              key={studio.value}
              onClick={() => {
                setStudioFilter(studio.value);
                setAttendancePage(1);
                setJournalPage(1);
              }}
              type="button"
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                studioFilter === studio.value
                  ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
              }`}
            >
              {studio.label}
            </button>
          ))}
        </div>
      )}

      <Tabs defaultValue="attendance-log" className="w-full space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <TabsList className="grid w-full max-w-md grid-cols-2 bg-zinc-100 dark:bg-zinc-900">
            <TabsTrigger value="attendance-log" className="flex items-center gap-1.5">
              <FileText className="size-4" />
              Attendance Log
            </TabsTrigger>
            <TabsTrigger value="journals" className="flex items-center gap-1.5">
              <Home className="size-4" />
              Work Journal
            </TabsTrigger>
          </TabsList>
          <div className="w-full sm:max-w-xs relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setAttendancePage(1);
                setJournalPage(1);
              }}
              className="h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 pl-9 pr-8 text-sm focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setAttendancePage(1);
                  setJournalPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        <LaporanAttendanceTab
          records={paginatedAttendanceRecords}
          totalCount={sortedRecords.length}
          page={attendancePage}
          pageSize={PAGE_SIZE}
          onPageChange={setAttendancePage}
          statusColor={statusColor}
          statusLabel={statusLabel}
          initialFrom={initialFrom}
          initialTo={initialTo}
          initialStatus={initialStatus}
          filterableStatuses={filterableStatuses}
          hasActiveFilters={hasActiveFilters}
          onRangeChange={updateRangeFilter}
          onStatusChange={updateStatusFilter}
          onResetFilters={resetFilters}
          onSort={handleSort}
          onSelectRecord={(record) => {
            setSelectedRecordForDetail(record);
            setIsDetailOpen(true);
          }}
        />

        <LaporanJournalsTab
          records={paginatedJournalRecords}
          totalCount={journalRecords.length}
          page={journalPage}
          pageSize={PAGE_SIZE}
          onPageChange={setJournalPage}
        />
      </Tabs>

      <AttendanceDetailDialog
        record={enrichedDetailRecord}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
      />
    </div>
  );
}
