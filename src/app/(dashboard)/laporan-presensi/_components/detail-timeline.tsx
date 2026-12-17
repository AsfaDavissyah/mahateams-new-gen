"use client";

import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type DetailRecord, formatDetailDate, formatDetailTime } from "./detail-dialog-helpers";
import { isMissedCheckout, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";

export function DetailTimeline({
  historyRecords,
  historyPage,
  pageSize,
  onPageChange,
  statusColor,
  statusLabel,
}: {
  historyRecords: NonNullable<DetailRecord["recentHistory"]>;
  historyPage: number;
  pageSize: number;
  onPageChange: (updater: (p: number) => number) => void;
  statusColor: Record<string, string>;
  statusLabel: Record<string, string>;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-4 space-y-3 shadow-xs">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800/80 pb-2.5">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
            <History className="size-4 text-indigo-600 dark:text-indigo-400" />
            Latest Attendance History
          </h4>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">Latest attendance records for this user.</p>
        </div>
      </div>

      {historyRecords.length === 0 ? (
        <div className="py-6 text-center text-zinc-400 dark:text-zinc-500 text-xs">No attendance records found.</div>
      ) : (
        <div className="space-y-3">
          {/* Mobile stacked cards */}
          <div className="sm:hidden divide-y divide-zinc-100 dark:divide-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            {historyRecords.slice((historyPage - 1) * pageSize, historyPage * pageSize).map((item) => (
              <div key={item.id} className="p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {formatDetailDate(item.attendanceDate)}
                  </span>
                  <Badge className={`text-[10px] font-semibold uppercase ${statusColor[item.status] ?? "bg-zinc-100 text-zinc-800"}`}>
                    {statusLabel[item.status] ?? item.status.replace("_", " ")}
                  </Badge>
                </div>
                <div className="text-xs font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                  {formatDetailTime(item.checkInAt)} -{" "}
                  {isMissedCheckout(item) ? (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold font-sans">{MISSED_CHECKOUT_LABEL}</span>
                  ) : (
                    formatDetailTime(item.checkOutAt)
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-200 dark:border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Date</TableHead>
                  <TableHead className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Times</TableHead>
                  <TableHead className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historyRecords.slice((historyPage - 1) * pageSize, historyPage * pageSize).map((item) => (
                  <TableRow key={item.id} className="border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                    <TableCell className="text-xs font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">{formatDetailDate(item.attendanceDate)}</TableCell>
                    <TableCell className="text-xs font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
                      {formatDetailTime(item.checkInAt)} -{" "}
                      {isMissedCheckout(item) ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">{MISSED_CHECKOUT_LABEL}</span>
                      ) : (
                        formatDetailTime(item.checkOutAt)
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-[10px] font-semibold uppercase ${statusColor[item.status] ?? "bg-zinc-100 text-zinc-800"}`}>
                        {statusLabel[item.status] ?? item.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {historyRecords.length > pageSize && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1">
              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                Showing {(historyPage - 1) * pageSize + 1} to {Math.min(historyPage * pageSize, historyRecords.length)} of {historyRecords.length} records
              </p>
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" disabled={historyPage <= 1} onClick={() => onPageChange((p) => Math.max(1, p - 1))} className="min-h-10 sm:min-h-7 sm:h-7 px-3 sm:px-2.5 text-xs cursor-pointer">
                  <ChevronLeft className="size-3.5 mr-1" /> Prev
                </Button>
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 px-1 tabular-nums">
                  {historyPage} / {Math.ceil(historyRecords.length / pageSize)}
                </span>
                <Button type="button" variant="outline" size="sm" disabled={historyPage >= Math.ceil(historyRecords.length / pageSize)} onClick={() => onPageChange((p) => p + 1)} className="min-h-10 sm:min-h-7 sm:h-7 px-3 sm:px-2.5 text-xs cursor-pointer">
                  Next <ChevronRight className="size-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
