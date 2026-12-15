"use client";

import { EVENT_TYPE_CONFIG } from "./page-config";
import { cn } from "@/lib/infra/utils";
import type { CalendarEvent } from "./calendar-types";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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

  return (
    <>
      <div className="grid grid-cols-7 mb-1">
        {DAY_LABELS.map((d) => (
          <div key={d} className="py-1 text-center text-xs font-semibold text-zinc-400">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-800">
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} className="min-h-24 bg-zinc-50 dark:bg-zinc-900/50" />
        ))}

        {Array.from({ length: totalDays }).map((_, i) => {
          const day = i + 1;
          const isToday = `${year}-${monthStr}` === todayMonthKey && day === todayDay;
          const cellEvents = dayEvents[day] ?? [];
          const hasEvent = cellEvents.length > 0;

          return (
            <div
              key={day}
              onClick={() => onDayClick(day)}
              className={cn(
                "min-h-24 p-2 bg-white dark:bg-zinc-950 transition-colors flex flex-col justify-between select-none",
                isSuperAdmin ? "cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/30" : "",
                hasEvent ? "bg-amber-50/20 dark:bg-amber-500/5" : "",
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium",
                    isToday
                      ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 font-bold"
                      : "text-zinc-700 dark:text-zinc-300",
                  )}
                >
                  {day}
                </span>
              </div>

              <div className="flex flex-col gap-1 mt-1.5 flex-1 justify-end">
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
                        "truncate rounded px-1.5 py-0.5 text-[9px] font-semibold leading-tight border transition-all",
                        cfg.color,
                        cfg.bg,
                        "border-transparent hover:border-current",
                      )}
                      title={`${ev.title}${ev.studio ? ` (${ev.studio.name})` : " (Global)"}`}
                    >
                      {ev.title}
                    </div>
                  );
                })}
                {cellEvents.length > 3 && (
                  <div className="text-[8px] text-zinc-400 font-bold text-right px-1">
                    +{cellEvents.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-2 justify-center sm:justify-start">
        {Object.entries(EVENT_TYPE_CONFIG).map(([key, cfg]) => (
          <span
            key={key}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border",
              cfg.color,
              cfg.bg,
              "border-transparent",
            )}
          >
            <span className="size-2 rounded-full bg-current" />
            {cfg.label}
          </span>
        ))}
      </div>
    </>
  );
}
