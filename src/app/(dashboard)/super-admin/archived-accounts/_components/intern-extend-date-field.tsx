"use client";

import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, isValid, parseISO, startOfDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/infra/utils";

export function getFutureDateKey(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0];
}

const PRESETS = [
  { label: "+1 Month", months: 1 },
  { label: "+2 Months", months: 2 },
  { label: "+3 Months", months: 3 },
  { label: "+6 Months", months: 6 },
];

type Props = {
  newEndDate: string;
  onChangeEndDate: (dateKey: string) => void;
};

/** Date selector popover and quick-extension presets for reactivating an intern. */
export function InternExtendDateField({ newEndDate, onChangeEndDate }: Props) {
  const [calendarMonth, setCalendarMonth] = useState<Date>(() =>
    newEndDate && isValid(parseISO(newEndDate)) ? parseISO(newEndDate) : parseISO(getFutureDateKey(1)),
  );
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);

  return (
    <div className="space-y-3 pt-1">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          New Internship End Date <span className="text-rose-500">*</span>
        </Label>
        <Popover
          open={datePopoverOpen}
          onOpenChange={(open) => {
            setDatePopoverOpen(open);
            if (open && newEndDate && isValid(parseISO(newEndDate))) {
              setCalendarMonth(parseISO(newEndDate));
            }
          }}
        >
          <PopoverTrigger
            nativeButton={false}
            render={
              <div
                role="button"
                tabIndex={0}
                className={cn(
                  "flex h-9 w-full items-center justify-between rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-1 text-xs shadow-xs transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-950 dark:focus-visible:ring-zinc-300 cursor-pointer select-none",
                  !newEndDate && "text-zinc-500 dark:text-zinc-400",
                )}
              />
            }
          >
            <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
              {newEndDate && isValid(parseISO(newEndDate)) ? format(parseISO(newEndDate), "PPP") : "Pick a new end date"}
            </span>
            <CalendarIcon className="size-4 text-zinc-500 dark:text-zinc-400 shrink-0 ml-2" />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0 z-50">
            <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-1 shadow-md">
              <Calendar
                mode="single"
                month={calendarMonth}
                onMonthChange={setCalendarMonth}
                selected={newEndDate && isValid(parseISO(newEndDate)) ? parseISO(newEndDate) : undefined}
                onSelect={(date) => {
                  if (date) {
                    onChangeEndDate(format(date, "yyyy-MM-dd"));
                    setCalendarMonth(date);
                    setDatePopoverOpen(false);
                  }
                }}
                disabled={(date) => startOfDay(date) <= startOfDay(new Date())}
              />
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[10px] text-zinc-400 uppercase font-bold">Quick Presets:</span>
        {PRESETS.map((preset) => {
          const presetDateKey = getFutureDateKey(preset.months);
          const isSelected = newEndDate === presetDateKey;
          const selectPreset = () => {
            onChangeEndDate(presetDateKey);
            setCalendarMonth(parseISO(presetDateKey));
          };
          return (
            <div
              key={preset.label}
              role="button"
              tabIndex={0}
              onClick={selectPreset}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  selectPreset();
                }
              }}
              className={cn(
                "text-[10px] px-2.5 py-1 rounded-md border font-medium transition-all cursor-pointer select-none outline-none",
                isSelected
                  ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300",
              )}
            >
              {preset.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}
