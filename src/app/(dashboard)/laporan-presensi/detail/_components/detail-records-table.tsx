"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ATTENDANCE_STATUS_COLOR, ATTENDANCE_STATUS_LABEL } from "@/lib/attendance/attendance-report";
import { isMissedCheckout, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";
import type { DetailAttendanceRecord } from "./detail-config";

/** Table of attendance detail records matching active filters. */
export function DetailRecordsTable({ records }: { records: DetailAttendanceRecord[] }) {
  if (records.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground text-sm">
        No attendance records found for these filters.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40px]">#</TableHead>
          <TableHead>Tanggal</TableHead>
          <TableHead>Anggota</TableHead>
          <TableHead>Status & Mode</TableHead>
          <TableHead>Check-In / Out</TableHead>
          <TableHead>Catatan / Plan</TableHead>
          <TableHead>Studio</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((r, idx) => {
          const formattedDate = new Date(r.attendanceDate).toLocaleDateString("id-ID", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          const checkInTime = r.checkInAt
            ? new Date(r.checkInAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
            : "-";
          const checkOutTime = r.checkOutAt
            ? new Date(r.checkOutAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
            : "-";
          const badgeColor = ATTENDANCE_STATUS_COLOR[r.status] || "bg-zinc-100 text-zinc-800";
          const statusText = ATTENDANCE_STATUS_LABEL[r.status] || r.status;

          return (
            <TableRow key={r.id}>
              <TableCell className="text-muted-foreground text-xs">{idx + 1}</TableCell>
              <TableCell className="font-medium text-xs whitespace-nowrap">
                {formattedDate}
              </TableCell>
              <TableCell>
                <div className="font-medium text-sm">{r.user.name}</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs text-muted-foreground">{r.user.email}</span>
                  <Badge
                    variant={r.user.memberStatus === "INTERN" ? "secondary" : "outline"}
                    className="text-[9px] uppercase px-1 py-0"
                  >
                    {r.user.memberStatus}
                  </Badge>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-1 items-start">
                  <Badge className={`text-xs font-semibold ${badgeColor}`}>{statusText}</Badge>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Mode: {r.workMode}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-xs whitespace-nowrap">
                <div>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    In: {checkInTime}
                  </span>
                  {r.lateMinutes && r.lateMinutes > 0 ? (
                    <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold block">
                      (Late {r.lateMinutes} min)
                    </span>
                  ) : null}
                </div>
                <div className="text-zinc-600 dark:text-zinc-400">
                  Out:{" "}
                  {isMissedCheckout(r) ? (
                    <span className="font-semibold text-amber-600 dark:text-amber-400">{MISSED_CHECKOUT_LABEL}</span>
                  ) : (
                    checkOutTime
                  )}
                </div>
              </TableCell>
              <TableCell className="text-xs min-w-[200px] max-w-md whitespace-pre-wrap break-words">
                {r.wfhPlan && (
                  <div>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">Plan: </span>
                    {r.wfhPlan}
                  </div>
                )}
                {r.wfhReport && (
                  <div className="mt-0.5">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Report:{" "}
                    </span>
                    {r.wfhReport}
                  </div>
                )}
                {r.moodNote && (
                  <div className="text-muted-foreground italic mt-0.5">&ldquo;{r.moodNote}&rdquo;</div>
                )}
                {!r.wfhPlan && !r.wfhReport && !r.moodNote && (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-xs font-medium whitespace-nowrap">
                {r.ownerStudio?.name || "-"}
                {r.locationValidationStatus === "OUTSIDE_RADIUS" && (
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 block font-semibold">
                    Out of Radius
                  </span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
