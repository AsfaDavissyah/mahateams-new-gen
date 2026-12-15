"use client";

import { format, isToday } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/infra/utils";
import { type AttendanceRecordItem, formatTime, statusBadgeStyle, statusLabel } from "./riwayat-helpers";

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
    <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shadow-xs p-4 sm:p-5">
      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-xs font-bold text-zinc-400 uppercase tracking-wider">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: startDayOffset }).map((_, i) => (
          <div key={`empty-${i}`} className="min-h-[85px] sm:min-h-[105px] rounded-xl bg-zinc-50/40 dark:bg-zinc-900/20 border border-transparent" />
        ))}
        {calendarDays.map((dayDate) => {
          const dateKey = format(dayDate, "yyyy-MM-dd");
          const record = recordsByDateKey.get(dateKey);
          const isCurrentDay = isToday(dayDate);
          const badgeConfig = record ? statusBadgeStyle[record.status] : null;

          return (
            <div
              key={dateKey}
              onClick={() => record && onSelectRecord(record)}
              className={cn(
                "min-h-[85px] sm:min-h-[105px] p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all",
                record
                  ? "bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-sm cursor-pointer"
                  : "bg-zinc-50/60 dark:bg-zinc-900/30 border-zinc-200/40 dark:border-zinc-800/40 text-zinc-400",
                isCurrentDay && "ring-2 ring-blue-600/30 border-blue-500"
              )}
            >
              <div className="flex items-center justify-between">
                <span className={cn("text-xs font-bold", isCurrentDay ? "text-blue-600 dark:text-blue-400" : "text-zinc-900 dark:text-zinc-100")}>
                  {format(dayDate, "d")}
                </span>
                {record && (
                  <span className="text-[9px] font-bold uppercase px-1 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                    {record.workMode}
                  </span>
                )}
              </div>
              {record ? (
                <div className="space-y-1 my-1">
                  <Badge variant="outline" className={cn("text-[9px] sm:text-[10px] font-semibold px-1.5 py-0.2 rounded-md w-full justify-start truncate", badgeConfig?.badgeClass)}>
                    <span className={cn("size-1 rounded-full shrink-0 mr-1", badgeConfig?.dotClass)} />
                    <span className="truncate">{statusLabel[record.status] ?? record.status}</span>
                  </Badge>
                  <div className="text-[9px] sm:text-[10px] text-zinc-500 font-mono hidden sm:block truncate">
                    {formatTime(record.checkInAt)} - {formatTime(record.checkOutAt)}
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-zinc-300 dark:text-zinc-600 italic">No log</div>
              )}
              {record?.lateMinutes && record.lateMinutes > 0 ? (
                <span className="text-[9px] text-amber-600 dark:text-amber-400 font-semibold truncate">+{record.lateMinutes}m late</span>
              ) : (
                <div />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
