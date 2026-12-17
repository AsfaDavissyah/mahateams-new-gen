"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/infra/utils";

export const SCHEDULE_EVENT_COLORS: Record<string, string> = {
  NATIONAL_HOLIDAY: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200/60 dark:border-rose-900/60",
  COMPANY_LEAVE: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/60 dark:border-amber-900/60",
  REGULAR_OFF_DAY: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200/60 dark:border-zinc-700/60",
  REPLACEMENT_WORKDAY: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-900/60",
  STUDIO_EVENT: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200/60 dark:border-blue-900/60",
};

export const ATTENDANCE_BADGE_CLASSES: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
  ON_TIME: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
  LATE: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900",
  WFH: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900",
  ALPHA: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-900",
  SICK: "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border-violet-200 dark:border-violet-900",
  LEAVE: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-900",
};

const ATTENDANCE_LABELS: Record<string, string> = {
  PRESENT: "On Time",
  ON_TIME: "On Time",
  LATE: "Late",
  WFH: "WFH",
  ALPHA: "Alpha",
  SICK: "Sick",
  LEAVE: "Leave",
  PERMISSION: "Permit",
  DISPENSATION: "Disp.",
};

export function getMobileScheduleBadge(opts: {
  isRealHoliday: boolean;
  isStudioOffDay: boolean;
  isWfh: boolean;
  attendance?: { status: string; workMode: string };
}) {
  if (opts.isRealHoliday) {
    return { dot: "bg-rose-500", label: "Holiday", pill: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" };
  }
  if (opts.attendance) {
    const st = opts.attendance.status;
    const dot =
      st === "LATE" ? "bg-amber-500"
      : st === "ALPHA" ? "bg-rose-500"
      : st === "WFH" ? "bg-blue-500"
      : st === "SICK" ? "bg-violet-500"
      : st === "LEAVE" ? "bg-sky-500"
      : "bg-emerald-500";
    const pill =
      st === "LATE" ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
      : st === "ALPHA" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
      : st === "WFH" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
      : st === "SICK" ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
      : st === "LEAVE" ? "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
    return { dot, label: ATTENDANCE_LABELS[st] ?? st, pill };
  }
  if (opts.isWfh) {
    return { dot: "bg-blue-500", label: "WFH", pill: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" };
  }
  if (!opts.isStudioOffDay) {
    return { dot: "bg-zinc-400 dark:bg-zinc-500", label: "WFO", pill: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" };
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
                {ATTENDANCE_LABELS[attendance.status] ?? attendance.status}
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
