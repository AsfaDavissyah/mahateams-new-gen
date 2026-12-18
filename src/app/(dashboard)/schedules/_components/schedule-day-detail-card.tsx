"use client";

import { Badge } from "@/components/ui/badge";
import {
  CALENDAR_EVENT_COLORS,
  CALENDAR_STATUS_TOKENS,
  getCalendarStatusToken,
  WORK_MODE_TOKENS,
} from "@/lib/calendar/calendar-tokens";
import { cn } from "@/lib/infra/utils";

export const SCHEDULE_EVENT_COLORS = CALENDAR_EVENT_COLORS;

export const ATTENDANCE_BADGE_CLASSES: Record<string, string> = Object.fromEntries(
  Object.entries(CALENDAR_STATUS_TOKENS).map(([k, v]) => [k, v.badgeClass]),
);

export function getMobileScheduleBadge(opts: {
  isRealHoliday: boolean;
  isStudioOffDay: boolean;
  isWfh: boolean;
  attendance?: { status: string; workMode: string };
}) {
  if (opts.isRealHoliday) {
    const t = CALENDAR_STATUS_TOKENS.HOLIDAY;
    return { dot: t.dotClass, label: t.label, pill: t.pillClass };
  }
  if (opts.attendance) {
    const t = getCalendarStatusToken(opts.attendance.status);
    return { dot: t.dotClass, label: t.label, pill: t.pillClass };
  }
  if (opts.isWfh) {
    const t = WORK_MODE_TOKENS.WFH;
    return { dot: t.dotClass, label: t.label, pill: t.pillClass };
  }
  if (!opts.isStudioOffDay) {
    const t = WORK_MODE_TOKENS.WFO;
    return { dot: t.dotClass, label: t.label, pill: t.pillClass };
  }
  return null;
}

export function ScheduleMobileLegend() {
  return (
    <div className="md:hidden mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px]">
      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400"><span className="size-2 rounded-full bg-emerald-500" /> On Time</span>
      <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400"><span className="size-2 rounded-full bg-amber-500" /> Late</span>
      <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400"><span className="size-2 rounded-full bg-rose-500" /> Alpha / Holiday</span>
      <span className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400"><span className="size-2 rounded-full bg-blue-500" /> WFH</span>
      <span className="inline-flex items-center gap-1 font-medium text-zinc-600 dark:text-zinc-400"><span className="size-2 rounded-full bg-zinc-400" /> WFO</span>
    </div>
  );
}

const fullDateFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function ScheduleDayDetailCard({
  date,
  dateKey,
  isToday,
  isStudioOffDay,
  isRealHoliday,
  isOptionalDay,
  isWfh,
  isInteractive,
  attendance,
  holidays,
  onToggleDayMode,
}: {
  date: Date;
  dateKey: string;
  isToday: boolean;
  isStudioOffDay: boolean;
  isRealHoliday: boolean;
  isOptionalDay: boolean;
  isWfh: boolean;
  isInteractive: boolean;
  attendance?: { status: string; workMode: string };
  holidays: { title: string; type: string }[];
  onToggleDayMode: (dateKey: string, isWfh: boolean) => void;
}) {
  return (
    <div className="md:hidden mt-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {fullDateFmt.format(date)}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {isToday && <Badge variant="secondary" className="text-[10px]">Today</Badge>}
            {isRealHoliday ? (
              <Badge variant="outline" className="text-[10px] border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">Holiday</Badge>
            ) : isStudioOffDay ? (
              <Badge variant="outline" className="text-[10px] bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">Off Day</Badge>
            ) : (
              <Badge variant="outline" className={cn("text-[10px] font-semibold", isWfh ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300" : "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300")}>
                {isWfh ? "WFH" : "WFO"}
              </Badge>
            )}
            {isOptionalDay && <Badge variant="outline" className="text-[10px] text-sky-600 border-sky-200">Optional</Badge>}
            {attendance && (
              <Badge variant="outline" className={cn("text-[10px] font-semibold", ATTENDANCE_BADGE_CLASSES[attendance.status] ?? "")}>
                {getCalendarStatusToken(attendance.status).label}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {holidays.length > 0 && (
        <div className="space-y-1">
          {holidays.map((ev, i) => (
            <div key={i} className={cn("rounded-md px-2 py-1 text-[11px] font-semibold border break-words", SCHEDULE_EVENT_COLORS[ev.type] ?? "bg-zinc-100 text-zinc-600 border-zinc-200")}>
              {ev.title}
            </div>
          ))}
        </div>
      )}

      {isInteractive && (
        <button
          type="button"
          onClick={() => onToggleDayMode(dateKey, isWfh)}
          className={cn(
            "w-full min-h-11 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center cursor-pointer border",
            isWfh
              ? "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
              : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700",
          )}
        >
          {isWfh ? "Switch to WFO" : "Set WFH"}
        </button>
      )}
    </div>
  );
}
