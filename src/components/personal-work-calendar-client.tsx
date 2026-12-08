"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Loader2,
  CalendarDays,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { dateOnly, formatDateKey } from "@/lib/calendar";
import {
  PersonalCalendarMonthData,
  fetchPersonalWorkCalendarMonthAction,
} from "@/app/(dashboard)/member/calendar-actions";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS_COLOR_MAP: Record<string, string> = {
  PRESENT: "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
  ON_TIME: "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
  LATE: "bg-orange-100 dark:bg-orange-950/50 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-900",
  WFH: "bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900",
  PERMISSION: "bg-amber-100 dark:bg-amber-950/50 text-amber-850 dark:text-amber-300 border-amber-200 dark:border-amber-900",
  SICK: "bg-purple-100 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-900",
  DISPENSATION: "bg-teal-100 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-900",
  LEAVE: "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900",
  ALPHA: "bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900",
  HOLIDAY: "bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900",
  OFF_DAY: "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700",
};

type Props = {
  initialData: PersonalCalendarMonthData;
  initialMonthKey?: string;
  className?: string;
};

export function PersonalWorkCalendarClient({
  initialData,
  initialMonthKey,
  className,
}: Props) {
  const [activeMonthKey, setActiveMonthKey] = useState(initialMonthKey || initialData.monthKey);
  const [cache, setCache] = useState<Record<string, PersonalCalendarMonthData>>({
    [initialData.monthKey]: initialData,
  });
  const [isPending, startTransition] = useTransition();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => {
    const [y] = (initialMonthKey || initialData.monthKey).split("-").map(Number);
    return y;
  });

  const currentData = cache[activeMonthKey] || initialData;
  const todayKey = formatDateKey(dateOnly());

  // Fast lookups
  const scheduleByDate = useMemo(() => {
    const map = new Map<string, { workMode: string; note: string | null }>();
    for (const s of currentData.schedules) {
      map.set(s.workDateKey, { workMode: s.workMode, note: s.note });
    }
    return map;
  }, [currentData.schedules]);

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, { status: string; isManualCorrection: boolean; workMode: string }>();
    for (const a of currentData.attendanceRecords) {
      map.set(a.attendanceDateKey, {
        status: a.status,
        isManualCorrection: a.isManualCorrection,
        workMode: a.workMode,
      });
    }
    return map;
  }, [currentData.attendanceRecords]);

  const picketDaysSet = useMemo(() => {
    return new Set(currentData.picketDays);
  }, [currentData.picketDays]);

  const holidaysMap = useMemo(() => {
    const map = new Map<string, { title: string; type: string }[]>();

    for (const ev of currentData.calendarEvents) {
      const start = new Date(ev.startDate).getTime();
      const end = new Date(ev.endDate).getTime();
      for (const day of currentData.days) {
        const [y, m, d] = day.dateKey.split("-").map(Number);
        const dayTs = Date.UTC(y, m - 1, d);
        if (dayTs >= start && dayTs <= end) {
          const list = map.get(day.dateKey) ?? [];
          list.push({ title: ev.title, type: ev.type });
          map.set(day.dateKey, list);
        }
      }
    }

    for (const apiHol of currentData.apiHolidays) {
      const list = map.get(apiHol.dateKey) ?? [];
      const alreadyHas = list.some((item) => item.title.toLowerCase() === apiHol.label.toLowerCase());
      if (!alreadyHas) {
        list.push({
          title: apiHol.label,
          type: apiHol.isCutiBersama ? "COMPANY_LEAVE" : "NATIONAL_HOLIDAY",
        });
        map.set(apiHol.dateKey, list);
      }
    }

    return map;
  }, [currentData.calendarEvents, currentData.apiHolidays, currentData.days]);

  const syncUrlMonth = (targetMonthKey: string) => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("month", targetMonthKey);
      window.history.replaceState(null, "", url.toString());
    }
  };

  const loadMonthData = async (targetMonthKey: string) => {
    setActiveMonthKey(targetMonthKey);
    syncUrlMonth(targetMonthKey);

    const [y] = targetMonthKey.split("-").map(Number);
    setPickerYear(y);

    if (cache[targetMonthKey]) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await fetchPersonalWorkCalendarMonthAction({ monthKey: targetMonthKey });
        setCache((prev) => ({ ...prev, [targetMonthKey]: result }));
      } catch (err) {
        console.error("Failed to load month calendar data:", err);
      }
    });
  };

  const handlePrevMonth = () => {
    const [year, month] = activeMonthKey.split("-").map(Number);
    let prevYear = year;
    let prevMonth = month - 1;
    if (prevMonth < 1) {
      prevMonth = 12;
      prevYear -= 1;
    }
    const prevKey = `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
    loadMonthData(prevKey);
  };

  const handleNextMonth = () => {
    const [year, month] = activeMonthKey.split("-").map(Number);
    let nextYear = year;
    let nextMonth = month + 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const nextKey = `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
    loadMonthData(nextKey);
  };

  const handleSelectMonthGrid = (monthIdx: number) => {
    const targetKey = `${pickerYear}-${String(monthIdx + 1).padStart(2, "0")}`;
    setPickerOpen(false);
    loadMonthData(targetKey);
  };

  // Previous month trailing days for leading blanks
  const prevMonthDays = useMemo(() => {
    const daysInPrevMonth = new Date(currentData.year, currentData.monthIndex, 0).getDate();
    const count = currentData.leadingBlankDays;
    const result: number[] = [];
    for (let i = count - 1; i >= 0; i--) {
      result.push(daysInPrevMonth - i);
    }
    return result;
  }, [currentData.year, currentData.monthIndex, currentData.leadingBlankDays]);

  // Next month leading days to complete the row / grid
  const nextMonthDays = useMemo(() => {
    const totalRendered = currentData.leadingBlankDays + currentData.days.length;
    const remainder = totalRendered % 7;
    const count = remainder === 0 ? 0 : 7 - remainder;
    const result: number[] = [];
    for (let i = 1; i <= count; i++) {
      result.push(i);
    }
    return result;
  }, [currentData.leadingBlankDays, currentData.days.length]);

  return (
    <Card id="kalender-kerja" className={cn("shadow-none border border-zinc-200 dark:border-zinc-800", className)}>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-150 dark:border-zinc-800 pb-3">
        <div>
          <CardTitle className="text-zinc-900 dark:text-zinc-50 text-base flex items-center gap-2">
            <span>My Work Calendar</span>
            {isPending && <Loader2 className="size-3.5 animate-spin text-zinc-400" />}
          </CardTitle>
          <CardDescription className="text-zinc-550 dark:text-zinc-450 text-xs">
            Work schedule, attendance records, and holiday calendar.
          </CardDescription>
        </div>

        {/* Month Navigation Suite */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            onClick={handlePrevMonth}
            className="h-8 w-8 cursor-pointer"
            title="Previous Month"
          >
            <ChevronLeft className="size-4" />
          </Button>

          {/* Month Popover Grid */}
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  className="h-8 px-3 text-xs font-bold min-w-[130px] justify-between cursor-pointer text-zinc-850 dark:text-zinc-200"
                />
              }
            >
              <CalendarIcon className="size-3.5 text-zinc-500 mr-1.5" />
              <span>{currentData.monthLabel}</span>
            </PopoverTrigger>
            <PopoverContent align="center" className="w-64 p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-lg rounded-xl">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-100 dark:border-zinc-800">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setPickerYear((y) => y - 1)}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{pickerYear}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setPickerYear((y) => y + 1)}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {MONTH_NAMES.map((mName, idx) => {
                  const mKey = `${pickerYear}-${String(idx + 1).padStart(2, "0")}`;
                  const isSelected = activeMonthKey === mKey;
                  return (
                    <Button
                      key={mName}
                      variant={isSelected ? "default" : "ghost"}
                      size="sm"
                      onClick={() => handleSelectMonthGrid(idx)}
                      className={cn(
                        "h-8 text-xs font-medium cursor-pointer rounded-lg",
                        isSelected && "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 font-bold"
                      )}
                    >
                      {mName.slice(0, 3)}
                    </Button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>

          <Button
            variant="outline"
            size="icon"
            onClick={handleNextMonth}
            className="h-8 w-8 cursor-pointer"
            title="Next Month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <div className={cn("w-full overflow-x-auto pb-1 scrollbar-thin transition-opacity duration-150", isPending && "opacity-60")}>
          <div className="min-w-[620px] sm:min-w-0 grid grid-cols-7 overflow-hidden rounded-md border border-zinc-250 dark:border-zinc-800 bg-white dark:bg-zinc-950 font-sans">
            {DAY_LABELS.map((label) => (
              <div
                key={label}
                className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 py-2 text-center text-xs font-semibold text-zinc-650 dark:text-zinc-400"
              >
                {label}
              </div>
            ))}

            {/* Previous Month Trailing Days (Muted) */}
            {prevMonthDays.map((dayNum, index) => (
              <div
                key={`prev-day-${index}`}
                className="min-h-16 sm:min-h-20 border-b border-r border-zinc-150 dark:border-zinc-800 p-1 sm:p-1.5 flex flex-col justify-between bg-zinc-50/50 dark:bg-zinc-900/30 select-none pointer-events-none"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600">
                    {dayNum}
                  </span>
                </div>
              </div>
            ))}

            {currentData.days.map((day) => {
              const schedule = scheduleByDate.get(day.dateKey);
              const attendanceRecord = attendanceByDate.get(day.dateKey);
              const isWfh = schedule?.workMode === "WFH";
              const isToday = day.dateKey === todayKey;
              const isPicket = picketDaysSet.has(day.dateKey);
              const dayHolidays = holidaysMap.get(day.dateKey) ?? [];

              const hasHoliday = dayHolidays.some(
                (h) =>
                  h.type === "NATIONAL_HOLIDAY" ||
                  h.type === "COMPANY_LEAVE" ||
                  h.type === "REGULAR_OFF_DAY"
              );
              const hasReplacement = dayHolidays.some((h) => h.type === "REPLACEMENT_WORKDAY");
              const isRealHoliday = hasHoliday && !hasReplacement;

              return (
                <div
                  key={day.dateKey}
                  className={cn(
                    "min-h-16 sm:min-h-20 border-b border-r border-zinc-150 dark:border-zinc-800 p-1 sm:p-1.5 flex flex-col justify-between bg-white dark:bg-zinc-950 transition-colors",
                    isToday && "bg-zinc-50 dark:bg-zinc-900/50"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-xs font-semibold",
                        isToday
                          ? "flex size-5 items-center justify-center rounded-full bg-zinc-950 dark:bg-zinc-100 text-[10px] text-white dark:text-zinc-950 font-bold"
                          : "text-zinc-700 dark:text-zinc-300"
                      )}
                    >
                      {day.dayNumber}
                    </span>

                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      {isPicket && (
                        <span className="rounded bg-amber-100 dark:bg-amber-950/40 text-amber-850 dark:text-amber-300 border border-amber-200 dark:border-amber-900 px-1 py-0.5 text-[8px] font-bold">
                          🧹
                        </span>
                      )}

                      {isRealHoliday ? (
                        <span className="rounded px-1 py-0.5 text-[8px] font-semibold border bg-rose-100 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900">
                          Holiday
                        </span>
                      ) : attendanceRecord ? (
                        <div className="flex flex-col items-end gap-0.5">
                          <span
                            className={cn(
                              "rounded px-1 py-0.5 text-[8px] font-semibold border uppercase",
                              STATUS_COLOR_MAP[attendanceRecord.status] || "bg-zinc-100 text-zinc-700 border-zinc-200"
                            )}
                          >
                            {attendanceRecord.status === "PRESENT" ? "Present" : attendanceRecord.status}
                          </span>
                          {attendanceRecord.isManualCorrection && (
                            <span className="text-[7px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 px-1 py-0.2 rounded border border-blue-100 dark:border-blue-900/50">
                              Corrected
                            </span>
                          )}
                        </div>
                      ) : isWfh ? (
                        <span className="rounded px-1 py-0.5 text-[8px] font-semibold border bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900">
                          WFH
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-1 flex flex-col gap-1">
                    {dayHolidays.map((h, hIdx) => (
                      <div
                        key={hIdx}
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[8px] font-bold border truncate max-w-full select-none text-left leading-tight",
                          h.type === "NATIONAL_HOLIDAY"
                            ? "bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900"
                            : h.type === "COMPANY_LEAVE"
                            ? "bg-orange-50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-900"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                        )}
                        title={h.title}
                      >
                        {h.title}
                      </div>
                    ))}

                    {isRealHoliday ? (
                      <p className="truncate text-[8px] text-zinc-400 font-medium">
                        Holiday
                      </p>
                    ) : schedule?.note ? (
                      <p className="truncate text-[8px] text-zinc-400 font-medium" title={schedule.note}>
                        {schedule.note}
                      </p>
                    ) : hasReplacement ? (
                      <p className="truncate text-[8px] text-zinc-500 font-semibold" title="Replacement Workday">
                        Replacement Day
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {/* Next Month Leading Days (Muted) */}
            {nextMonthDays.map((dayNum, index) => (
              <div
                key={`next-day-${index}`}
                className="min-h-16 sm:min-h-20 border-b border-r border-zinc-150 dark:border-zinc-800 p-1 sm:p-1.5 flex flex-col justify-between bg-zinc-50/50 dark:bg-zinc-900/30 select-none pointer-events-none"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600">
                    {dayNum}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
