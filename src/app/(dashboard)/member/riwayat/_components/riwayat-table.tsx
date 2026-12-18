"use client";

import Link from "next/link";
import { FileEdit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/infra/utils";
import { isMissedCheckout, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";
import {
  type AttendanceRecordItem,
  formatDate,
  formatTime,
  isCorrectionEligible,
  statusBadgeStyle,
  statusLabel,
} from "./riwayat-helpers";

export function RiwayatTable({
  records,
  monthLabel,
  maxCorrectionDays,
  onSelectRecord,
}: {
  records: AttendanceRecordItem[];
  monthLabel: string;
  maxCorrectionDays: number;
  onSelectRecord: (record: AttendanceRecordItem) => void;
}) {
  return (
    <div className="rounded-xl border border-zinc-200/60 dark:border-zinc-800/60 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-zinc-50/70 dark:bg-zinc-900/50">
            <TableRow className="hover:bg-transparent border-zinc-200/80 dark:border-zinc-800/80">
              <TableHead className="w-[140px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Date</TableHead>
              <TableHead className="w-[80px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Mode</TableHead>
              <TableHead className="w-[130px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Status</TableHead>
              <TableHead className="w-[150px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Check-in / Out</TableHead>
              <TableHead className="w-[110px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Late / Early</TableHead>
              <TableHead className="w-[140px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Studio</TableHead>
              <TableHead className="text-right text-xs font-bold text-zinc-600 dark:text-zinc-300">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="p-0">
                  <EmptyState title={`No attendance records found for ${monthLabel}.`} />
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => {
                const badgeConfig = statusBadgeStyle[record.status] ?? {
                  badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
                  dotClass: "bg-zinc-400",
                };
                const isEligible = isCorrectionEligible(record, maxCorrectionDays);

                return (
                  <TableRow key={record.id} onClick={() => onSelectRecord(record)} className="cursor-pointer hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60 transition-colors border-zinc-100 dark:border-zinc-800/60">
                    <TableCell className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 whitespace-nowrap">{formatDate(record.attendanceDate)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[10px] font-bold px-1.5 py-0.2 rounded-md", record.workMode === "WFH" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900" : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700")}>
                        {record.workMode}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1.5", badgeConfig.badgeClass)}>
                        <span className={cn("size-1.5 rounded-full", badgeConfig.dotClass)} />
                        <span>{statusLabel[record.status] ?? record.status}</span>
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                      {record.checkInAt ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono">{formatTime(record.checkInAt)} - {formatTime(record.checkOutAt)}</span>
                          {isMissedCheckout(record) && (
                            <Badge variant="outline" className="text-[10px] font-semibold px-1.5 py-0 border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                              {MISSED_CHECKOUT_LABEL}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-zinc-400 italic">No check-in</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      {record.lateMinutes > 0 ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold text-[11px]">+{record.lateMinutes}m late</span>
                      ) : record.earlyCheckoutMinutes > 0 ? (
                        <span className="text-orange-600 dark:text-orange-400 text-[11px]">-{record.earlyCheckoutMinutes}m early</span>
                      ) : (
                        <span className="text-zinc-400 text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[140px]">{record.ownerStudio?.name ?? "-"}</TableCell>
                    <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {isEligible && (
                          <Link href={`/member/corrections?recordId=${record.id}`} prefetch={false} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-7 px-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40")} title="Submit correction for this record">
                            <FileEdit className="size-3 mr-1" />
                            <span>Correct</span>
                          </Link>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => onSelectRecord(record)} className="h-7 px-2 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
                          Details
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
