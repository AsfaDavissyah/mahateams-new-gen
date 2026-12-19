"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { cn } from "@/lib/infra/utils";
import { dateOnly, formatDateKey, type PersonalCalendarMonthData } from "@/lib/calendar/calendar";
import { fetchPersonalWorkCalendarMonthAction } from "@/app/(dashboard)/member/_actions/calendar-actions";
import { CalendarDayCell } from "@/components/shared/calendar/calendar-day-cell";
import { CalendarGridFrame } from "@/components/shared/calendar/calendar-grid-frame";
import {
  CALENDAR_EVENT_COLORS,
  CALENDAR_STATUS_TOKENS,
  getCalendarStatusToken,
  WORK_MODE_TOKENS,
} from "@/lib/calendar/calendar-tokens";
import {
  getPersonalCalendarMobileBadge,
  PersonalCalendarDayDetail,
  PersonalCalendarLegend,
} from "./personal-calendar-day-detail";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type Props = {
  initialData: PersonalCalendarMonthData;
  initialMonthKey?: string;
  className?: string;
  onMonthChange?: (monthKey: string) => void;
  onAttendanceSelect?: (dateKey: string) => void;
};

export function PersonalWorkCalendarClient({
  initialData,
  initialMonthKey,
  className,
  onMonthChange,
  onAttendanceSelect,
}: Props) {
  const [activeMonthKey, setActiveMonthKey] = useState(initialMonthKey || initialData.monthKey);
  const [cache, setCache] = useState<Record<string, PersonalCalendarMonthData>>({
    [initialData.monthKey]: initialData,
  });
  const [isPending, startTransition] = useTransition();
  const [selectedDateKey, setSelectedDateKey] = useState("");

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

  const loadMonthData = async (targetMonthKey: string) => {
    setActiveMonthKey(targetMonthKey);
    onMonthChange?.(targetMonthKey);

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

  const activeMobileKey = currentData.days.some((d) => d.dateKey === selectedDateKey)
    ? selectedDateKey
    : (currentData.days.find((d) => d.dateKey === todayKey)?.dateKey ?? currentData.days[0]?.dateKey ?? "");

  const activeDay = currentData.days.find((d) => d.dateKey === activeMobileKey);
  const activeDaySchedule = activeDay ? scheduleByDate.get(activeDay.dateKey) : undefined;
  const activeDayAttendance = activeDay ? attendanceByDate.get(activeDay.dateKey) : undefined;
  const activeDayHolidays = activeDay ? (holidaysMap.get(activeDay.dateKey) ?? []) : [];
  const activeDayDow = activeDay ? new Date(`${activeDay.dateKey}T00:00:00.000Z`).getUTCDay() : -1;
  const activeDayIsStudioOffDay = activeDayDow >= 0 && currentData.weeklyOffDays.includes(activeDayDow);
  const activeDayIsOptional = activeDayDow >= 0 && currentData.weeklyOptionalDays.includes(activeDayDow);
  const activeDayIsRealHoliday =
    activeDayHolidays.some((h) => h.type === "NATIONAL_HOLIDAY" || h.type === "COMPANY_LEAVE" || h.type === "REGULAR_OFF_DAY") &&
    !activeDayHolidays.some((h) => h.type === "REPLACEMENT_WORKDAY");

  return (
    <Card id="kalender-kerja" className={cn("shadow-none border border-zinc-200 dark:border-zinc-800", className)}>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-150 dark:border-zinc-800 pb-3">
        <div>
          <CardTitle className="text-zinc-900 dark:text-zinc-50 text-base flex items-center gap-2">
            <span>My Work Calendar</span>
            {isPending && <LoadingSpinner size={14} className="text-zinc-400" />}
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

      <CardContent className="pt-4 p-2.5 sm:p-5">
        <div className={cn("w-full transition-opacity duration-150", isPending && "opacity-60")}>
          <CalendarGridFrame
            bare
            optionalDayIndices={currentData.weeklyOptionalDays}
            leadingBlanks={prevMonthDays}
            trailingBlanks={nextMonthDays}
            footerSlot={
              <>
                <PersonalCalendarLegend />
                {activeDay && (
                  <PersonalCalendarDayDetail
                    dateKey={activeDay.dateKey}
                    isToday={activeDay.dateKey === todayKey}
                    isRealHoliday={activeDayIsRealHoliday}
                    isStudioOffDay={activeDayIsStudioOffDay}
                    isOptionalDay={activeDayIsOptional}
                    isWfh={activeDaySchedule?.workMode === "WFH"}
                    isPicket={picketDaysSet.has(activeDay.dateKey)}
                    attendanceStatus={activeDayAttendance?.status}
                    isManualCorrection={activeDayAttendance?.isManualCorrection}
                    note={activeDaySchedule?.note}
                    holidays={activeDayHolidays}
                    onViewDetail={
                      activeDayAttendance && onAttendanceSelect
                        ? () => onAttendanceSelect(activeDay.dateKey)
                        : undefined
                    }
                  />
                )}
              </>
            }
          >
            {currentData.days.map((day) => {
              const schedule = scheduleByDate.get(day.dateKey);
              const attendanceRecord = attendanceByDate.get(day.dateKey);
              const isWfh = schedule?.workMode === "WFH";
              const isToday = day.dateKey === todayKey;
              const isPicket = picketDaysSet.has(day.dateKey);
              const dayHolidays = holidaysMap.get(day.dateKey) ?? [];
              const hasHoliday = dayHolidays.some((h) => h.type === "NATIONAL_HOLIDAY" || h.type === "COMPANY_LEAVE" || h.type === "REGULAR_OFF_DAY");
              const isRealHoliday = hasHoliday && !dayHolidays.some((h) => h.type === "REPLACEMENT_WORKDAY");
              const hasReplacement = dayHolidays.some((h) => h.type === "REPLACEMENT_WORKDAY");
              const dayOfWeek = new Date(`${day.dateKey}T00:00:00.000Z`).getUTCDay();
              const isStudioOffDay = currentData.weeklyOffDays.includes(dayOfWeek);
              const isOptionalDay = currentData.weeklyOptionalDays.includes(dayOfWeek);
              const mobileBadge = getPersonalCalendarMobileBadge({ isRealHoliday, isStudioOffDay, isWfh, attendanceStatus: attendanceRecord?.status });
              const statusToken = attendanceRecord ? getCalendarStatusToken(attendanceRecord.status) : null;
              const tone = isRealHoliday || isStudioOffDay ? "off" : isOptionalDay ? "optional" : isWfh ? "wfh" : "default";

              const desktopHeaderRight = (
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {isPicket && (
                    <span className="rounded bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900 px-1 py-0.2 text-[8px] font-bold">
                      🧹
                    </span>
                  )}
                  {isRealHoliday ? (
                    <span className={cn("rounded px-1.5 py-0.2 text-[9px] font-bold uppercase border", CALENDAR_STATUS_TOKENS.HOLIDAY.badgeClass)}>Holiday</span>
                  ) : statusToken ? (
                    <div className="flex flex-col items-end gap-0.5">
                      <span className={cn("rounded px-1.5 py-0.2 text-[9px] font-bold uppercase border", statusToken.badgeClass)}>{statusToken.label}</span>
                      {attendanceRecord?.isManualCorrection && (
                        <span className="text-[7px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 px-1 py-0.2 rounded border border-blue-100 dark:border-blue-900/50">Corrected</span>
                      )}
                    </div>
                  ) : isWfh ? (
                    <span className={cn("rounded px-1.5 py-0.2 text-[9px] font-bold uppercase border", WORK_MODE_TOKENS.WFH.badgeClass)}>WFH</span>
                  ) : !isStudioOffDay ? (
                    <span className={cn("rounded px-1.5 py-0.2 text-[9px] font-bold uppercase border", WORK_MODE_TOKENS.WFO.badgeClass)}>WFO</span>
                  ) : null}
                </div>
              );

              return (
                <CalendarDayCell
                  key={day.dateKey}
                  dayNumber={day.dayNumber}
                  tone={tone}
                  isToday={isToday}
                  isSelectedMobile={day.dateKey === activeMobileKey}
                  mobileBreakpoint="md"
                  mobileBadge={mobileBadge}
                  mobileTopRight={isPicket ? <span className="text-[8px] leading-none" title="Picket">🧹</span> : null}
                  onSelect={() => setSelectedDateKey(day.dateKey)}
                  onDesktopSelect={
                    attendanceRecord && onAttendanceSelect
                      ? () => onAttendanceSelect(day.dateKey)
                      : undefined
                  }
                  desktopHeaderRight={desktopHeaderRight}
                >
                  <div className="mt-1 flex flex-col gap-1">
                    {isOptionalDay && !isRealHoliday && (
                      <span className="text-[8px] font-semibold text-sky-600 dark:text-sky-400 leading-tight">Optional</span>
                    )}
                    {dayHolidays.map((h, hIdx) => (
                      <div key={hIdx} className={cn("rounded px-1.5 py-0.5 text-[9px] font-bold border truncate max-w-full select-none text-left leading-tight", CALENDAR_EVENT_COLORS[h.type] ?? "bg-zinc-100 text-zinc-600 border-zinc-200")} title={h.title}>
                        {h.title}
                      </div>
                    ))}
                    {isRealHoliday ? (
                      <p className="truncate text-[9px] text-zinc-400 font-medium">Holiday</p>
                    ) : schedule?.note ? (
                      <p className="truncate text-[9px] text-zinc-400 font-medium" title={schedule.note}>{schedule.note}</p>
                    ) : hasReplacement ? (
                      <p className="truncate text-[9px] text-zinc-500 font-semibold" title="Replacement Workday">Replacement Day</p>
                    ) : null}
                  </div>
                </CalendarDayCell>
              );
            })}
          </CalendarGridFrame>
        </div>
      </CardContent>
    </Card>
  );
}
