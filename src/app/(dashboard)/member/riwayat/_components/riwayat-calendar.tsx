"use client";

import { format, isToday } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/infra/utils";
import {
  type AttendanceRecordItem,
  formatTime,
  mobileStatusMeta,
  statusBadgeStyle,
  statusLabel,
} from "./riwayat-helpers";

export function RiwayatCalendar({
  calendarDays,
  startDayOffset,
  recordsByDateKey,
  onSelectRecord,
}: {
  calendarDays: Date[];
  startDayOffset: number;
  recordsByDateKey: Map<string, AttendanceRecordItem>;
  onSelectRecord: (record: AttendanceRecordItem) => void;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shadow-xs p-2.5 sm:p-5">
      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-[10px] sm:text-xs font-bold text-zinc-400 uppercase tracking-wider">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: startDayOffset }).map((_, i) => (
          <div key={`empty-${i}`} className="min-h-[54px] sm:min-h-[105px] rounded-xl bg-zinc-50/40 dark:bg-zinc-900/20 border border-transparent" />
        ))}
        {calendarDays.map((dayDate) => {
          const dateKey = format(dayDate, "yyyy-MM-dd");
          const record = recordsByDateKey.get(dateKey);
          const isCurrentDay = isToday(dayDate);
          const badgeConfig = record ? statusBadgeStyle[record.status] : null;
          const mobileMeta = record ? (mobileStatusMeta[record.status] ?? { label: statusLabel[record.status] ?? record.status, pillClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" }) : null;
          const cellClass = cn(
            "min-h-[54px] sm:min-h-[105px] p-1 sm:p-2.5 rounded-xl border flex flex-col justify-between text-left transition-all",
            record
              ? "bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-sm cursor-pointer active:scale-[0.98]"
              : "bg-zinc-50/60 dark:bg-zinc-900/30 border-zinc-200/40 dark:border-zinc-800/40 text-zinc-400",
            isCurrentDay && "ring-2 ring-blue-600/30 border-blue-500"
          );

          const cellContent = (
            <>
              <div className="flex items-center justify-between w-full">
                <span className={cn("text-[11px] sm:text-xs font-bold tabular-nums", isCurrentDay ? "text-blue-600 dark:text-blue-400" : "text-zinc-900 dark:text-zinc-100")}>
                  {format(dayDate, "d")}
                </span>
                {record && (
                  <span className={cn(
                    "hidden sm:inline text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border",
                    record.workMode === "WFH"
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900"
                      : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                  )}>
                    {record.workMode}
                  </span>
                )}
              </div>
              {record ? (
                <>
                  <div className="sm:hidden flex flex-col items-center gap-0.5 my-auto max-w-full">
                    <span className={cn("size-1.5 rounded-full", badgeConfig?.dotClass ?? "bg-zinc-400")} />
                    <span className={cn("text-[7.5px] font-bold px-1 py-0.5 rounded leading-none truncate max-w-full", mobileMeta?.pillClass)}>
                      {mobileMeta?.label}
                    </span>
                  </div>
                  <div className="hidden sm:block space-y-1 my-1 w-full">
                    <Badge variant="outline" className={cn("text-[10px] font-semibold px-1.5 py-0.2 rounded-md w-full justify-start truncate", badgeConfig?.badgeClass)}>
                      <span className={cn("size-1 rounded-full shrink-0 mr-1", badgeConfig?.dotClass)} />
                      <span className="truncate">{statusLabel[record.status] ?? record.status}</span>
                    </Badge>
                    <div className="text-[10px] text-zinc-500 font-mono tabular-nums truncate">
                      {formatTime(record.checkInAt)} - {formatTime(record.checkOutAt)}
                    </div>
                  </div>
                </>
              ) : (
                <div className="hidden sm:block text-[10px] text-zinc-300 dark:text-zinc-600 italic">No log</div>
              )}
              {record?.lateMinutes && record.lateMinutes > 0 ? (
                <span className="hidden sm:inline text-[9px] text-amber-600 dark:text-amber-400 font-semibold truncate">+{record.lateMinutes}m late</span>
              ) : (
                <div className="hidden sm:block" />
              )}
            </>
          );

          return record ? (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectRecord(record)}
              aria-label={`${format(dayDate, "d MMM yyyy")}: ${statusLabel[record.status] ?? record.status} (${record.workMode})`}
              className={cellClass}
            >
              {cellContent}
            </button>
          ) : (
            <div key={dateKey} className={cellClass}>
              {cellContent}
            </div>
          );
        })}
      </div>
      <div className="sm:hidden mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400"><span className="size-2 rounded-full bg-emerald-500" /> On Time</span>
          <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400"><span className="size-2 rounded-full bg-amber-500" /> Late</span>
          <span className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400"><span className="size-2 rounded-full bg-blue-500" /> WFH</span>
          <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400"><span className="size-2 rounded-full bg-rose-500" /> Alpha</span>
          <span className="inline-flex items-center gap-1 font-medium text-violet-700 dark:text-violet-400"><span className="size-2 rounded-full bg-violet-500" /> Sick/Leave</span>
        </div>
        <span className="text-zinc-500 dark:text-zinc-400">Tap marked day for details</span>
      </div>
    </div>
  );
}
