"use client";

import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CALENDAR_EVENT_COLORS,
  CALENDAR_STATUS_TOKENS,
  getCalendarStatusToken,
  WORK_MODE_TOKENS,
} from "@/lib/calendar/calendar-tokens";
import { cn } from "@/lib/infra/utils";

const fullDateFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function getPersonalCalendarMobileBadge(opts: {
  isRealHoliday: boolean;
  isStudioOffDay: boolean;
  isWfh: boolean;
  attendanceStatus?: string;
}) {
  if (opts.isRealHoliday) {
    return CALENDAR_STATUS_TOKENS.HOLIDAY;
  }
  if (opts.attendanceStatus) {
    return getCalendarStatusToken(opts.attendanceStatus);
  }
  if (opts.isWfh) {
    return WORK_MODE_TOKENS.WFH;
  }
  if (!opts.isStudioOffDay) {
    return WORK_MODE_TOKENS.WFO;
  }
  return null;
}

import {
  ATTENDANCE_LEGEND_ITEMS,
  CalendarLegend,
  type CalendarLegendItem,
} from "@/components/shared/calendar/calendar-legend";

export const PERSONAL_CALENDAR_LEGEND_ITEMS: CalendarLegendItem[] = [
  ...ATTENDANCE_LEGEND_ITEMS,
  { label: "Picket", emoji: "🧹", textClass: "text-amber-700 dark:text-amber-300" },
];

export function PersonalCalendarLegend() {
  return <CalendarLegend items={PERSONAL_CALENDAR_LEGEND_ITEMS} mobileOnly="md" />;
}

export function PersonalCalendarDayDetail({
  dateKey,
  isToday,
  isRealHoliday,
  isStudioOffDay,
  isOptionalDay,
  isWfh,
  isPicket,
  attendanceStatus,
  isManualCorrection,
  note,
  holidays,
  onViewDetail,
}: {
  dateKey: string;
  isToday: boolean;
  isRealHoliday: boolean;
  isStudioOffDay: boolean;
  isOptionalDay: boolean;
  isWfh: boolean;
  isPicket: boolean;
  attendanceStatus?: string;
  isManualCorrection?: boolean;
  note?: string | null;
  holidays: { title: string; type: string }[];
  onViewDetail?: () => void;
}) {
  const modeToken = isWfh ? WORK_MODE_TOKENS.WFH : WORK_MODE_TOKENS.WFO;
  const statusToken = attendanceStatus ? getCalendarStatusToken(attendanceStatus) : null;

  return (
    <div className="md:hidden mt-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
          {fullDateFmt.format(new Date(`${dateKey}T00:00:00.000Z`))}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {isToday && <Badge variant="secondary" className="text-[10px]">Today</Badge>}
          {isRealHoliday ? (
            <Badge variant="outline" className={cn("text-[10px] font-semibold", CALENDAR_STATUS_TOKENS.HOLIDAY.badgeClass)}>Holiday</Badge>
          ) : isStudioOffDay ? (
            <Badge variant="outline" className="text-[10px] bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">Off Day</Badge>
          ) : (
            <Badge variant="outline" className={cn("text-[10px] font-semibold", modeToken.badgeClass)}>{modeToken.label}</Badge>
          )}
          {isOptionalDay && (
            <Badge variant="outline" className="text-[10px] text-sky-600 border-sky-200 dark:border-sky-900 dark:text-sky-400">Optional</Badge>
          )}
          {statusToken && (
            <Badge variant="outline" className={cn("text-[10px] font-semibold", statusToken.badgeClass)}>{statusToken.label}</Badge>
          )}
          {isManualCorrection && (
            <Badge variant="outline" className="text-[10px] border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">Corrected</Badge>
          )}
          {isPicket && (
            <Badge variant="outline" className="text-[10px] border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">🧹 Picket</Badge>
          )}
        </div>
      </div>
      {holidays.length > 0 && (
        <div className="space-y-1">
          {holidays.map((h, i) => (
            <div key={i} className={cn("rounded-md px-2 py-1 text-[11px] font-semibold border break-words", CALENDAR_EVENT_COLORS[h.type] ?? "bg-zinc-100 text-zinc-600 border-zinc-200")}>
              {h.title}
            </div>
          ))}
        </div>
      )}
      {note && <p className="text-xs text-zinc-600 dark:text-zinc-400 break-words">{note}</p>}
      {attendanceStatus && onViewDetail && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onViewDetail}
          className="w-full min-h-9 text-xs font-semibold justify-between cursor-pointer"
        >
          <span>View Attendance Details</span>
          <ArrowUpRight className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
