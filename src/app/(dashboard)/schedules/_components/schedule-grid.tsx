"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { dayLabels } from "@/lib/calendar/calendar";
import { cn } from "@/lib/infra/utils";
import { ATTENDANCE_BADGE_CLASSES, getMobileScheduleBadge, SCHEDULE_EVENT_COLORS, ScheduleDayDetailCard, ScheduleMobileLegend } from "./schedule-day-detail-card";
import type { ScheduleUser } from "./schedule-types";

type CalendarDay = { date: Date; dateKey: string; dayNumber: number };

type Props = {
  selectedUser: ScheduleUser | null;
  wfoCount: number;
  wfhCount: number;
  prevMonthDays: number[];
  nextMonthDays: number[];
  days: CalendarDay[];
  todayKey: string;
  isSuperAdmin: boolean;
  offDaysOfWeek: number[];
  optionalDaysOfWeek: number[];
  scheduleByDate: Map<string, { workMode: string }>;
  attendanceMap: Map<string, { status: string; workMode: string }>;
  holidayMap: Map<string, { title: string; type: string }[]>;
  onToggleDayMode: (dateKey: string, isWfh: boolean) => void;
};

export function ScheduleGrid(props: Props) {
  const {
    selectedUser, wfoCount, wfhCount, prevMonthDays, nextMonthDays, days, todayKey,
    isSuperAdmin, offDaysOfWeek, optionalDaysOfWeek, scheduleByDate, attendanceMap,
    holidayMap, onToggleDayMode,
  } = props;

  const [selectedDateKey, setSelectedDateKey] = useState("");
  const activeDateKey = days.some((d) => d.dateKey === selectedDateKey) ? selectedDateKey : (days.find((d) => d.dateKey === todayKey)?.dateKey ?? days[0]?.dateKey ?? "");

  const getDayMeta = (day: CalendarDay) => {
    const schedule = scheduleByDate.get(day.dateKey);
    const attendance = attendanceMap.get(day.dateKey);
    const isWfh = schedule?.workMode === "WFH";
    const isCurrentDay = day.dateKey === todayKey;
    const isPastDay = day.dateKey < todayKey;
    const dayOfWeek = day.date.getDay();
    const isStudioOffDay = offDaysOfWeek.includes(dayOfWeek);
    const isOptionalDay = optionalDaysOfWeek.includes(dayOfWeek);
    const dayHolidays = holidayMap.get(day.dateKey) ?? [];
    const hasHoliday = dayHolidays.some((h) => h.type === "NATIONAL_HOLIDAY" || h.type === "COMPANY_LEAVE" || h.type === "REGULAR_OFF_DAY");
    const isRealHoliday = hasHoliday && !dayHolidays.some((h) => h.type === "REPLACEMENT_WORKDAY");
    const isInteractive = isSuperAdmin && !isRealHoliday && !isStudioOffDay && !isPastDay && Boolean(selectedUser);
    return { attendance, isWfh, isCurrentDay, isStudioOffDay, isOptionalDay, dayHolidays, isRealHoliday, isInteractive };
  };

  const activeDay = days.find((d) => d.dateKey === activeDateKey);
  const activeMeta = activeDay ? getDayMeta(activeDay) : null;

  return (
    <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shadow-xs p-3 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 shrink-0 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center font-bold text-sm text-zinc-800 dark:text-zinc-200">
            {selectedUser?.name.charAt(0).toUpperCase() ?? "U"}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
              {selectedUser ? selectedUser.name : "No member selected"}
            </h3>
            <p className="text-xs text-zinc-500 flex flex-wrap items-center gap-x-1.5 mt-0.5">
              <Building2 className="size-3 shrink-0 text-zinc-400" />
              <span>{selectedUser?.defaultStudio?.name ?? "No default studio"}</span>
              {selectedUser?.placements[0]?.studio.name && <span>• Placed in {selectedUser.placements[0].studio.name}</span>}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-xs font-bold px-2.5 py-0.5 bg-zinc-50 dark:bg-zinc-900 w-fit tabular-nums">
          {wfoCount} WFO • {wfhCount} WFH
        </Badge>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-[10px] sm:text-xs font-bold text-zinc-400 uppercase tracking-wider">
        {dayLabels.map((label, idx) => {
          const isOpt = optionalDaysOfWeek.includes((idx + 1) % 7);
          return (
            <div key={label} className="py-1">
              <span>{label}</span>
              {isOpt && <span className="text-[9px] text-sky-500 ml-1 lowercase">(opt)</span>}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {prevMonthDays.map((dayNum, index) => (
          <div key={`prev-blank-${index}`} className="min-h-[54px] sm:min-h-[96px] md:min-h-[115px] p-1 sm:p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 flex flex-col justify-between select-none pointer-events-none">
            <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600 tabular-nums">{dayNum}</span>
          </div>
        ))}

        {days.map((day) => {
          const { attendance, isWfh, isCurrentDay, isStudioOffDay, isOptionalDay, dayHolidays, isRealHoliday, isInteractive } = getDayMeta(day);
          const isSelectedMobile = day.dateKey === activeDateKey;
          const mobileBadge = getMobileScheduleBadge({ isRealHoliday, isStudioOffDay, isWfh, attendance });

          return (
            <div
              key={day.dateKey}
              className={cn(
                "min-h-[54px] sm:min-h-[96px] md:min-h-[115px] p-1 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all relative group",
                isRealHoliday || isStudioOffDay
                  ? "bg-zinc-50/70 dark:bg-zinc-900/40 border-zinc-200/50 dark:border-zinc-800/50"
                  : isOptionalDay
                  ? "bg-sky-50/30 dark:bg-sky-950/20 border-sky-200/40 dark:border-sky-900/40"
                  : isWfh
                  ? "bg-blue-50/40 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-900/50"
                  : "bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800",
                isCurrentDay && "ring-2 ring-blue-600/40 border-blue-500 shadow-2xs",
                isSelectedMobile && "ring-2 ring-blue-500 md:ring-0"
              )}
            >
              <button type="button" onClick={() => setSelectedDateKey(day.dateKey)} className="md:hidden flex flex-col items-center justify-between w-full h-full py-0.5 cursor-pointer">
                <span className={cn("text-xs font-bold tabular-nums", isCurrentDay ? "text-blue-600 dark:text-blue-400 font-extrabold" : isRealHoliday || isStudioOffDay ? "text-zinc-400 dark:text-zinc-600" : "text-zinc-900 dark:text-zinc-100")}>
                  {day.dayNumber}
                </span>
                {mobileBadge && (
                  <div className="flex flex-col items-center gap-0.5 max-w-full">
                    <span className={cn("size-1.5 rounded-full", mobileBadge.dot)} />
                    <span className={cn("text-[7.5px] font-bold px-1 py-0.5 rounded leading-none truncate max-w-full", mobileBadge.pill)}>
                      {mobileBadge.label}
                    </span>
                  </div>
                )}
              </button>

              <div className="hidden md:flex md:flex-col md:justify-between h-full">
                <div>
                  <div className="flex items-center justify-between">
                    <span className={cn("text-xs font-bold tabular-nums", isCurrentDay ? "text-blue-600 dark:text-blue-400 font-extrabold" : isRealHoliday || isStudioOffDay ? "text-zinc-400 dark:text-zinc-600" : "text-zinc-900 dark:text-zinc-100")}>
                      {day.dayNumber}
                    </span>
                    {isRealHoliday ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900">Holiday</span>
                    ) : attendance ? (
                      <span className={cn("text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border", ATTENDANCE_BADGE_CLASSES[attendance.status] ?? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-900")}>
                        {attendance.status}
                      </span>
                    ) : isWfh ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-900">WFH</span>
                    ) : !isStudioOffDay ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">WFO</span>
                    ) : null}
                  </div>
                  {dayHolidays.length > 0 && (
                    <div className="mt-1.5 space-y-1">
                      {dayHolidays.map((ev, i) => (
                        <div key={i} className={cn("truncate rounded px-1.5 py-0.5 text-[9px] font-bold leading-tight border", SCHEDULE_EVENT_COLORS[ev.type] ?? "bg-zinc-100 text-zinc-600 border-zinc-200")} title={ev.title}>
                          {ev.title}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {isInteractive && (
                  <div className="mt-2 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80">
                    <button type="button" onClick={() => onToggleDayMode(day.dateKey, isWfh)} className={cn("w-full py-1 px-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer border shadow-2xs", isWfh ? "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400" : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700 shadow-xs")}>
                      <span>{isWfh ? "Switch to WFO" : "Set WFH"}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {nextMonthDays.map((dayNum, index) => (
          <div key={`next-blank-${index}`} className="min-h-[54px] sm:min-h-[96px] md:min-h-[115px] p-1 sm:p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 flex flex-col justify-between select-none pointer-events-none">
            <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600 tabular-nums">{dayNum}</span>
          </div>
        ))}
      </div>

      <ScheduleMobileLegend />

      {activeDay && activeMeta && (
        <ScheduleDayDetailCard
          date={activeDay.date} dateKey={activeDay.dateKey} isToday={activeMeta.isCurrentDay}
          isStudioOffDay={activeMeta.isStudioOffDay} isRealHoliday={activeMeta.isRealHoliday}
          isOptionalDay={activeMeta.isOptionalDay} isWfh={activeMeta.isWfh}
          isInteractive={activeMeta.isInteractive} attendance={activeMeta.attendance}
          holidays={activeMeta.dayHolidays} onToggleDayMode={onToggleDayMode}
        />
      )}
    </div>
  );
}
