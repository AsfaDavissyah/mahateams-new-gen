"use client";

import { format, isToday } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { CalendarDayCell } from "@/components/shared/calendar/calendar-day-cell";
import { CalendarGridFrame } from "@/components/shared/calendar/calendar-grid-frame";
import { CalendarLegend, type CalendarLegendItem } from "@/components/shared/calendar/calendar-legend";
import { cn } from "@/lib/infra/utils";
import {
  type AttendanceRecordItem,
  formatTime,
  mobileStatusMeta,
  statusBadgeStyle,
  statusLabel,
} from "./riwayat-helpers";

const RIWAYAT_DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const RIWAYAT_LEGEND_ITEMS: CalendarLegendItem[] = [
  { label: "On Time", dotClass: "bg-emerald-500", textClass: "text-emerald-700 dark:text-emerald-400" },
  { label: "Late", dotClass: "bg-amber-500", textClass: "text-amber-700 dark:text-amber-400" },
  { label: "WFH", dotClass: "bg-blue-500", textClass: "text-blue-700 dark:text-blue-400" },
  { label: "Alpha", dotClass: "bg-rose-500", textClass: "text-rose-700 dark:text-rose-400" },
  { label: "Sick/Leave", dotClass: "bg-violet-500", textClass: "text-violet-700 dark:text-violet-400" },
];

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
    <CalendarGridFrame
      dayLabels={RIWAYAT_DAY_LABELS}
      leadingBlanks={startDayOffset}
      cellHeightClass="min-h-[54px] sm:min-h-[105px]"
      footerSlot={<CalendarLegend items={RIWAYAT_LEGEND_ITEMS} hint="Tap marked day for details" mobileOnly="sm" />}
    >
      {calendarDays.map((dayDate) => {
        const dateKey = format(dayDate, "yyyy-MM-dd");
        const record = recordsByDateKey.get(dateKey);
        const badgeConfig = record ? statusBadgeStyle[record.status] : null;
        const mobileMeta = record
          ? (mobileStatusMeta[record.status] ?? {
              label: statusLabel[record.status] ?? record.status,
              pillClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
            })
          : null;

        return (
          <CalendarDayCell
            key={dateKey}
            dayNumber={Number(format(dayDate, "d"))}
            tone={record ? "default" : "off"}
            isToday={isToday(dayDate)}
            mobileBreakpoint="sm"
            cellHeightClass="min-h-[54px] sm:min-h-[105px]"
            mobileBadge={
              record && mobileMeta
                ? { dotClass: badgeConfig?.dotClass ?? "bg-zinc-400", pillClass: mobileMeta.pillClass, label: mobileMeta.label }
                : null
            }
            onSelect={record ? () => onSelectRecord(record) : undefined}
            ariaLabel={record ? `${format(dayDate, "d MMM yyyy")}: ${statusLabel[record.status] ?? record.status} (${record.workMode})` : undefined}
            desktopHeaderRight={
              record ? (
                <span
                  className={cn(
                    "text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border",
                    record.workMode === "WFH"
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900"
                      : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700",
                  )}
                >
                  {record.workMode}
                </span>
              ) : null
            }
          >
            {record ? (
              <>
                <div className="space-y-1 my-1 w-full">
                  <Badge variant="outline" className={cn("text-[10px] font-semibold px-1.5 py-0.2 rounded-md w-full justify-start truncate", badgeConfig?.badgeClass)}>
                    <span className={cn("size-1 rounded-full shrink-0 mr-1", badgeConfig?.dotClass)} />
                    <span className="truncate">{statusLabel[record.status] ?? record.status}</span>
                  </Badge>
                  <div className="text-[10px] text-zinc-500 font-mono tabular-nums truncate">
                    {formatTime(record.checkInAt)} - {formatTime(record.checkOutAt)}
                  </div>
                </div>
                {record.lateMinutes > 0 ? (
                  <span className="text-[9px] text-amber-600 dark:text-amber-400 font-semibold truncate">+{record.lateMinutes}m late</span>
                ) : (
                  <div />
                )}
              </>
            ) : (
              <div className="text-[10px] text-zinc-300 dark:text-zinc-600 italic">No log</div>
            )}
          </CalendarDayCell>
        );
      })}
    </CalendarGridFrame>
  );
}
