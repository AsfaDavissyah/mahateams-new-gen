"use client";

import { CalendarDayCell } from "@/components/shared/calendar/calendar-day-cell";
import { CalendarGridFrame } from "@/components/shared/calendar/calendar-grid-frame";
import { CALENDAR_EVENT_COLORS } from "@/lib/calendar/calendar-tokens";
import { cn } from "@/lib/infra/utils";
import { EVENT_TYPE_CONFIG } from "./page-config";
import type { CalendarEvent } from "./calendar-types";

const EVENT_SHORT_LABELS: Record<string, { label: string; dotClass: string; pillClass: string }> = {
  NATIONAL_HOLIDAY: { label: "Holiday", dotClass: "bg-rose-500", pillClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" },
  COMPANY_LEAVE: { label: "Leave", dotClass: "bg-amber-500", pillClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300" },
  REGULAR_OFF_DAY: { label: "Off Day", dotClass: "bg-zinc-400", pillClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
  REPLACEMENT_WORKDAY: { label: "Workday", dotClass: "bg-emerald-500", pillClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" },
  STUDIO_EVENT: { label: "Event", dotClass: "bg-blue-500", pillClass: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" },
};

type Props = {
  year: number;
  month: number;
  firstDay: number;
  totalDays: number;
  todayMonthKey: string;
  todayDay: number;
  dayEvents: Record<number, CalendarEvent[]>;
  isSuperAdmin: boolean;
  onDayClick: (dayNumber: number) => void;
};

/** Interactive month grid displaying calendar events and event type legend. */
export function CalendarMonthGrid({
  year,
  month,
  firstDay,
  totalDays,
  todayMonthKey,
  todayDay,
  dayEvents,
  isSuperAdmin,
  onDayClick,
}: Props) {
  const monthStr = String(month).padStart(2, "0");

  const legend = (
    <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap gap-2 justify-center sm:justify-start">
      {Object.entries(EVENT_TYPE_CONFIG).map(([key, cfg]) => (
        <span
          key={key}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border",
            CALENDAR_EVENT_COLORS[key] ?? `${cfg.color} ${cfg.bg} border-transparent`,
          )}
        >
          <span className="size-2 rounded-full bg-current" />
          {cfg.label}
        </span>
      ))}
    </div>
  );

  return (
    <CalendarGridFrame
      leadingBlanks={firstDay}
      cellHeightClass="min-h-[54px] sm:min-h-[105px]"
      footerSlot={legend}
    >
      {Array.from({ length: totalDays }).map((_, i) => {
        const day = i + 1;
        const isToday = `${year}-${monthStr}` === todayMonthKey && day === todayDay;
        const cellEvents = dayEvents[day] ?? [];
        const hasEvent = cellEvents.length > 0;
        const firstMeta = hasEvent
          ? (EVENT_SHORT_LABELS[cellEvents[0].type] ?? {
              label: "Event",
              dotClass: "bg-blue-500",
              pillClass: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
            })
          : null;
        const canClick = isSuperAdmin || hasEvent;

        return (
          <CalendarDayCell
            key={day}
            dayNumber={day}
            tone={hasEvent ? "event" : "default"}
            isToday={isToday}
            mobileBreakpoint="sm"
            cellHeightClass="min-h-[54px] sm:min-h-[105px]"
            mobileBadge={firstMeta}
            mobileTopRight={
              cellEvents.length > 1 ? (
                <span className="text-[9px] font-bold text-zinc-500 tabular-nums">+{cellEvents.length - 1}</span>
              ) : null
            }
            onSelect={() => canClick && onDayClick(day)}
            disabled={!canClick}
          >
            <div className="flex flex-col gap-1 mt-1.5 flex-1 justify-end w-full">
              {cellEvents.slice(0, 3).map((ev) => {
                const cfg = EVENT_TYPE_CONFIG[ev.type] || {
                  label: ev.type,
                  color: "text-zinc-600 dark:text-zinc-300",
                  bg: "bg-zinc-100 dark:bg-zinc-800",
                };
                return (
                  <div
                    key={ev.id}
                    className={cn(
                      "truncate rounded px-1.5 py-0.5 text-[9px] font-bold leading-tight border transition-all",
                      CALENDAR_EVENT_COLORS[ev.type] ?? `${cfg.color} ${cfg.bg} border-transparent`,
                    )}
                    title={`${ev.title}${ev.studio ? ` (${ev.studio.name})` : " (Global)"}`}
                  >
                    {ev.title}
                  </div>
                );
              })}
              {cellEvents.length > 3 && (
                <div className="text-[8px] text-zinc-400 font-bold text-right px-1 tabular-nums">
                  +{cellEvents.length - 3} more
                </div>
              )}
            </div>
          </CalendarDayCell>
        );
      })}
    </CalendarGridFrame>
  );
}
