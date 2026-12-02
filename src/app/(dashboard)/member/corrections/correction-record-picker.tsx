"use client";

import React, { useState, useMemo } from "react";
import { format, startOfDay, subDays } from "date-fns";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export type RecordItem = {
  id: string;
  attendanceDate: Date | string;
  status: string;
};

interface CorrectionRecordPickerProps {
  id?: string;
  recentRecords: RecordItem[];
  selectedRecordId: string;
  onSelectRecord: (recordId: string) => void;
  statusLabel: Record<string, string>;
  statusColor: Record<string, string>;
  maxCorrectionDays?: number;
  disabled?: boolean;
}

// Compact summarized status config for calendar cells and legend
const STATUS_INDICATOR_CONFIG: Record<
  string,
  { label: string; fullLabel: string; textClass: string; dotClass: string; bgClass: string; borderClass: string }
> = {
  ALPHA: {
    label: "Alpha",
    fullLabel: "Absent / Alpha",
    textClass: "text-red-600 dark:text-red-400",
    dotClass: "bg-red-500",
    bgClass: "bg-red-50/70 dark:bg-red-950/20",
    borderClass: "border-red-200 dark:border-red-900/50",
  },
  LATE: {
    label: "Late",
    fullLabel: "Late",
    textClass: "text-amber-600 dark:text-amber-400",
    dotClass: "bg-amber-500",
    bgClass: "bg-amber-50/70 dark:bg-amber-950/20",
    borderClass: "border-amber-200 dark:border-amber-900/50",
  },
  ON_TIME: {
    label: "On Time",
    fullLabel: "On Time",
    textClass: "text-emerald-600 dark:text-emerald-400",
    dotClass: "bg-emerald-500",
    bgClass: "bg-emerald-50/70 dark:bg-emerald-950/20",
    borderClass: "border-emerald-200 dark:border-emerald-900/50",
  },
  PRESENT: {
    label: "Present",
    fullLabel: "Present",
    textClass: "text-emerald-600 dark:text-emerald-400",
    dotClass: "bg-emerald-500",
    bgClass: "bg-emerald-50/70 dark:bg-emerald-950/20",
    borderClass: "border-emerald-200 dark:border-emerald-900/50",
  },
  WFH: {
    label: "WFH",
    fullLabel: "Work From Home",
    textClass: "text-blue-600 dark:text-blue-400",
    dotClass: "bg-blue-500",
    bgClass: "bg-blue-50/70 dark:bg-blue-950/20",
    borderClass: "border-blue-200 dark:border-blue-900/50",
  },
  SICK: {
    label: "Sick",
    fullLabel: "Sick Leave",
    textClass: "text-violet-600 dark:text-violet-400",
    dotClass: "bg-violet-500",
    bgClass: "bg-violet-50/70 dark:bg-violet-950/20",
    borderClass: "border-violet-200 dark:border-violet-900/50",
  },
  PERMISSION: {
    label: "Permit",
    fullLabel: "Personal Leave",
    textClass: "text-amber-600 dark:text-amber-400",
    dotClass: "bg-amber-500",
    bgClass: "bg-amber-50/70 dark:bg-amber-950/20",
    borderClass: "border-amber-200 dark:border-amber-900/50",
  },
  DISPENSATION: {
    label: "Dispen",
    fullLabel: "Official Dispensation",
    textClass: "text-teal-600 dark:text-teal-400",
    dotClass: "bg-teal-500",
    bgClass: "bg-teal-50/70 dark:bg-teal-950/20",
    borderClass: "border-teal-200 dark:border-teal-900/50",
  },
  LEAVE: {
    label: "Leave",
    fullLabel: "Annual Leave",
    textClass: "text-sky-600 dark:text-sky-400",
    dotClass: "bg-sky-500",
    bgClass: "bg-sky-50/70 dark:bg-sky-950/20",
    borderClass: "border-sky-200 dark:border-sky-900/50",
  },
  HOLIDAY: {
    label: "Holiday",
    fullLabel: "Holiday",
    textClass: "text-zinc-500 dark:text-zinc-400",
    dotClass: "bg-zinc-400",
    bgClass: "bg-zinc-100 dark:bg-zinc-900",
    borderClass: "border-zinc-200 dark:border-zinc-800",
  },
  OFF_DAY: {
    label: "Off",
    fullLabel: "Off Day",
    textClass: "text-zinc-500 dark:text-zinc-400",
    dotClass: "bg-zinc-400",
    bgClass: "bg-zinc-100 dark:bg-zinc-900",
    borderClass: "border-zinc-200 dark:border-zinc-800",
  },
};

function formatIsoDateKey(date: Date | string): string {
  if (typeof date === "string") {
    return date.slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

export function CorrectionRecordPicker({
  recentRecords,
  selectedRecordId,
  onSelectRecord,
  statusLabel,
  statusColor,
  maxCorrectionDays = 14,
  disabled = false,
}: CorrectionRecordPickerProps) {
  const [open, setOpen] = useState(false);

  // Map attendance records by both local format and ISO date key for foolproof date matching
  const recordsByDateKey = useMemo(() => {
    const map = new Map<string, RecordItem>();
    for (const record of recentRecords) {
      const isoKey = formatIsoDateKey(record.attendanceDate);
      map.set(isoKey, record);

      const d = new Date(record.attendanceDate);
      const localKey = format(d, "yyyy-MM-dd");
      map.set(localKey, record);
    }
    return map;
  }, [recentRecords]);

  const selectedRecord = useMemo(() => {
    return recentRecords.find((r) => r.id === selectedRecordId) ?? null;
  }, [recentRecords, selectedRecordId]);

  const selectedDate = useMemo(() => {
    return selectedRecord ? new Date(selectedRecord.attendanceDate) : undefined;
  }, [selectedRecord]);

  const today = useMemo(() => startOfDay(new Date()), []);
  const minAllowedDate = useMemo(() => startOfDay(subDays(new Date(), maxCorrectionDays)), [maxCorrectionDays]);

  const [calendarMonth, setCalendarMonth] = useState<Date>(selectedDate ?? today);

  const selectedConfig = selectedRecord
    ? STATUS_INDICATOR_CONFIG[selectedRecord.status] ?? {
        label: statusLabel[selectedRecord.status] ?? selectedRecord.status,
        fullLabel: statusLabel[selectedRecord.status] ?? selectedRecord.status,
        textClass: "text-zinc-600 dark:text-zinc-400",
        dotClass: "bg-zinc-400",
        bgClass: "bg-zinc-50 dark:bg-zinc-900/40",
        borderClass: "border-zinc-200 dark:border-zinc-800",
      }
    : null;

  return (
    <div className="w-full space-y-2.5">
      <input type="hidden" name="recordId" value={selectedRecordId} required />

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen && selectedDate) {
            setCalendarMonth(selectedDate);
          }
        }}
      >
        <PopoverTrigger asChild>
          <div
            role="button"
            tabIndex={0}
            className={cn(
              "w-full min-h-11 h-auto px-3 py-2 rounded-lg border bg-white dark:bg-zinc-950 text-left text-sm flex items-center justify-between gap-2 transition-all cursor-pointer shadow-xs",
              open
                ? "border-zinc-950 dark:border-zinc-300 ring-2 ring-zinc-950/10 dark:ring-zinc-300/10"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700",
              disabled && "opacity-50 cursor-not-allowed pointer-events-none"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="flex size-7 items-center justify-center rounded-md bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 shrink-0">
                <CalendarIcon className="size-4 text-zinc-600 dark:text-zinc-400" />
              </div>

              {selectedRecord && selectedDate ? (
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm whitespace-nowrap">
                    {format(selectedDate, "EEE, dd MMM yyyy")}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap leading-tight",
                      statusColor[selectedRecord.status] ?? "bg-zinc-100 text-zinc-700"
                    )}
                  >
                    {statusLabel[selectedRecord.status] ?? selectedRecord.status}
                  </Badge>
                </div>
              ) : (
                <span className="text-zinc-400 dark:text-zinc-500 text-xs sm:text-sm">
                  Select Attendance Date from Calendar...
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {selectedRecord && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRecord("");
                  }}
                  className="p-1 rounded-md text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  title="Clear selection"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <span className="text-xs text-zinc-400 font-medium hidden sm:inline">Choose</span>
            </div>
          </div>
        </PopoverTrigger>

        {/* Compact Popover - Matches input width on mobile, standard 350px on desktop */}
        <PopoverContent align="start" sideOffset={6} className="w-[var(--trigger-width)] sm:w-auto p-0 z-50 border-0 shadow-2xl">
          <Card className="w-full sm:w-[350px] overflow-hidden border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 sm:p-3.5 shadow-xl">
            <CardContent className="flex flex-col gap-2.5 p-0">
              {/* Header Info */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 truncate">
                    Select Record Date
                  </h4>
                  <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                    Allowed: last {maxCorrectionDays} days (H-{maxCorrectionDays} to Today)
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 font-semibold shrink-0">
                  {recentRecords.length} records
                </Badge>
              </div>

              <Separator className="bg-zinc-100 dark:bg-zinc-800" />

              {/* Custom Calendar with Non-truncated Day Indicators */}
              <div className="w-full flex justify-center">
                <Calendar
                  mode="single"
                  month={calendarMonth}
                  onMonthChange={setCalendarMonth}
                  selected={selectedDate}
                  onSelect={(date) => {
                    if (date) {
                      const localKey = format(date, "yyyy-MM-dd");
                      const foundRecord = recordsByDateKey.get(localKey);
                      if (foundRecord) {
                        onSelectRecord(foundRecord.id);
                        setOpen(false);
                      }
                    }
                  }}
                  disabled={(date) => {
                    const d = startOfDay(date);
                    if (d > today || d < minAllowedDate) return true;
                    const localKey = format(date, "yyyy-MM-dd");
                    return !recordsByDateKey.has(localKey);
                  }}
                  className="p-0 w-full [--cell-size:--spacing(9)] sm:[--cell-size:--spacing(11)]"
                  components={{
                    DayButton: ({ children, modifiers, day, ...props }) => {
                      const localKey = format(day.date, "yyyy-MM-dd");
                      const record = recordsByDateKey.get(localKey);
                      const indicator = record ? STATUS_INDICATOR_CONFIG[record.status] : null;
                      const isEligible = Boolean(record) && !modifiers.disabled;

                      return (
                        <CalendarDayButton
                          day={day}
                          modifiers={modifiers}
                          className={cn(
                            "relative flex flex-col items-center justify-center h-9 sm:h-10 w-full py-0.5 transition-all",
                            isEligible && !modifiers.selected && "hover:bg-zinc-100 dark:hover:bg-zinc-900 font-medium cursor-pointer",
                            modifiers.selected && "bg-blue-600 text-white font-bold"
                          )}
                          {...props}
                        >
                          <span className="text-xs font-semibold leading-none">{children}</span>
                          {indicator && !modifiers.outside && (
                            <div className="flex items-center gap-0.5 mt-0.5 max-w-full px-0.5">
                              <span
                                className={cn(
                                  "size-1 sm:size-1.5 rounded-full shrink-0",
                                  modifiers.selected ? "bg-white" : indicator.dotClass
                                )}
                                title={indicator.fullLabel}
                              />
                              <span
                                className={cn(
                                  "text-[7.5px] sm:text-[8.5px] font-bold uppercase leading-none tracking-tight truncate",
                                  modifiers.selected ? "text-white" : indicator.textClass
                                )}
                              >
                                {indicator.label}
                              </span>
                            </div>
                          )}
                        </CalendarDayButton>
                      );
                    },
                  }}
                />
              </div>

              {/* Status Legend with all available statuses */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                <div className="text-[9px] font-bold text-zinc-400 uppercase mb-1">
                  Status Legend:
                </div>
                <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[10px]">
                  {Object.entries(STATUS_INDICATOR_CONFIG).map(([key, item]) => (
                    <span key={key} className={cn("inline-flex items-center gap-1 font-medium", item.textClass)}>
                      <span className={cn("size-1.5 rounded-full shrink-0", item.dotClass)} />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </PopoverContent>
      </Popover>

      {/* Selected Date Summary Card - Responsive layout on the form */}
      {selectedRecord && selectedDate && selectedConfig && (
        <div
          className={cn(
            "rounded-xl border p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 animate-in fade-in duration-200 shadow-2xs",
            selectedConfig.bgClass,
            selectedConfig.borderClass
          )}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">
              Selected Attendance Record
            </p>
            <p className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {format(selectedDate, "EEEE, dd MMMM yyyy")}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Current recorded status: <strong className={selectedConfig.textClass}>{selectedConfig.fullLabel}</strong>
            </p>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "self-start sm:self-center shrink-0 font-bold text-xs px-2.5 py-1",
              selectedConfig.textClass,
              selectedConfig.borderClass
            )}
          >
            {selectedConfig.fullLabel}
          </Badge>
        </div>
      )}
    </div>
  );
}
