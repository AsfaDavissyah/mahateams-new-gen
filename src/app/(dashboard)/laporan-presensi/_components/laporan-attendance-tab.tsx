"use client";

import { ArrowUpDown, FileText } from "lucide-react";
import { TabsContent } from "@/components/ui/tabs";
import { Table, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableCard } from "@/components/shared/card/table-card";
import { RangePicker } from "@/components/shared/filters/range-picker";
import { ATTENDANCE_STATUS_LABEL } from "@/lib/attendance/attendance-report";
import { AttendanceTableBodyClient } from "../attendance-table-body-client";
import type { DetailRecord } from "@/components/widgets/user-detail/user-detail-dialog";
import { LaporanPaginationFooter } from "./laporan-pagination-footer";

const SORT_COLUMNS = [
  { key: "name", label: "Name" },
  { key: "date", label: "Date" },
  { key: "studio", label: "Studio" },
  { key: "mode", label: "Mode" },
  { key: "status", label: "Status" },
  { key: "checkin", label: "In" },
  { key: "checkout", label: "Out" },
] as const;

type Props = {
  records: DetailRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  statusColor: Record<string, string>;
  statusLabel: Record<string, string>;
  initialFrom: string;
  initialTo: string;
  initialStatus: string;
  filterableStatuses: readonly string[];
  hasActiveFilters: boolean;
  onRangeChange: (range: { from?: string; to?: string }) => void;
  onStatusChange: (status: string) => void;
  onResetFilters: () => void;
  onSort: (field: string) => void;
  onSelectRecord: (record: DetailRecord) => void;
};

/** Attendance Log tab panel with URL filter bar, sortable table, and pagination. */
export function LaporanAttendanceTab({
  records,
  totalCount,
  page,
  pageSize,
  onPageChange,
  statusColor,
  statusLabel,
  initialFrom,
  initialTo,
  initialStatus,
  filterableStatuses,
  hasActiveFilters,
  onRangeChange,
  onStatusChange,
  onResetFilters,
  onSort,
  onSelectRecord,
}: Props) {
  return (
    <TabsContent value="attendance-log">
      <TableCard
        title="Attendance Details"
        description="Detailed list of check-in and check-out logs for team members."
        icon={FileText}
        action={
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <label htmlFor="report-range" className="text-xs font-medium text-muted-foreground">
                Period
              </label>
              <RangePicker from={initialFrom} to={initialTo} onChange={onRangeChange} />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="report-status" className="text-xs font-medium text-muted-foreground">
                Status
              </label>
              <select
                id="report-status"
                name="status"
                value={initialStatus}
                onChange={(e) => onStatusChange(e.target.value)}
                className="h-9 rounded-md border border-input bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-3 text-sm focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="ALL">All Statuses</option>
                {filterableStatuses.map((item) => (
                  <option key={item} value={item}>
                    {ATTENDANCE_STATUS_LABEL[item]}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="h-9 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Reset Filter
              </button>
            )}
          </div>
        }
      >
        <div className="overflow-x-auto min-w-0 w-full max-w-full">
          <Table>
            <TableHeader>
              <TableRow>
                {SORT_COLUMNS.map((col) => (
                  <TableHead key={col.key}>
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className="flex items-center gap-1 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                    >
                      {col.label}
                      <ArrowUpDown className="size-3" />
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <AttendanceTableBodyClient
              records={records}
              statusColor={statusColor}
              statusLabel={statusLabel}
              onSelectRecord={onSelectRecord}
            />
          </Table>
        </div>
        <LaporanPaginationFooter
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={onPageChange}
        />
      </TableCard>
    </TabsContent>
  );
}
