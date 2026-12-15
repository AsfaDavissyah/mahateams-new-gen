"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/infra/utils";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export type DateRangeValue = {
  /** "YYYY-MM-DD" */
  from: string;
  /** "YYYY-MM-DD" */
  to: string;
};

type DateRangePickerProps = {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  align?: "start" | "end" | "center";
};

function parseValidISO(key: string): Date | undefined {
  if (!key) return undefined;
  const parsed = parseISO(key);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function formatShort(key: string) {
  const parsed = parseValidISO(key);
  if (!parsed) return "";
  return format(parsed, "dd MMM yyyy");
}

function toKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function DateRangePicker({
  value,
  onChange,
  align = "start",
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [hoveredDay, setHoveredDay] = React.useState<Date | undefined>(
    undefined
  );

  // Pending selection: null = no new range started yet; a Date = waiting for end date.
  const [pendingFrom, setPendingFrom] = React.useState<Date | null>(null);

  // Sync transient state when the popover opens.
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setPendingFrom(null);
      setHoveredDay(undefined);
    }
    setOpen(nextOpen);
  };

  const parsedFrom = parseValidISO(value.from);
  const parsedTo = parseValidISO(value.to);

  // Selection is fully controlled by our own state (not react-day-picker's
  // internal range state) so changing an existing range always starts fresh.
  const displayedRange: { from: Date; to?: Date } | undefined = pendingFrom
    ? {
        from: pendingFrom,
        to:
          hoveredDay && hoveredDay >= pendingFrom
            ? hoveredDay
            : undefined,
      }
    : parsedFrom
      ? {
          from: parsedFrom,
          to: parsedTo,
        }
      : undefined;

  const handleDayClick = (date: Date) => {
    if (!pendingFrom) {
      // 1st click: start a new range, keep popover open.
      setPendingFrom(date);
      return;
    }
    // 2nd click: complete the range and close.
    const [a, b] =
      pendingFrom <= date ? [pendingFrom, date] : [date, pendingFrom];
    setPendingFrom(null);
    onChange({ from: toKey(a), to: toKey(b) });
    setOpen(false);
  };

  // Quick month column (Jan–Dec): click = whole month of the viewed year.
  // Uses the year currently shown in the calendar via value.from.
  const handleMonthColumnClick = (monthIndex: number) => {
    const parsedYear = Number(value.from.split("-")[0]);
    const y = Number.isFinite(parsedYear) && parsedYear >= 1900 ? parsedYear : new Date().getFullYear();
    const start = new Date(Date.UTC(y, monthIndex, 1));
    const lastDay = new Date(Date.UTC(y, monthIndex + 1, 0));
    setPendingFrom(null);
    onChange({ from: toKey(start), to: toKey(lastDay) });
    setOpen(false);
  };

  const isMonthColumnActive = (monthIndex: number) => {
    if (!parsedFrom || pendingFrom) return false;
    const [, m] = value.from.split("-").map(Number);
    return m - 1 === monthIndex;
  };
  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="font-normal"
          />
        }
      >
        <CalendarIcon className="size-4 text-muted-foreground" />
        {parsedFrom && parsedTo
          ? `${formatShort(value.from)} – ${formatShort(value.to)}`
          : parsedFrom
            ? formatShort(value.from)
            : "All Period"}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align={align}>
        <div className="flex gap-3">
          {/* Left column: calendar */}
          <Calendar
            mode="range"
            selected={displayedRange}
            onDayClick={(date) => handleDayClick(date)}
            onDayMouseEnter={(date) => setHoveredDay(date)}
            onDayMouseLeave={() => setHoveredDay(undefined)}
            numberOfMonths={1}
            captionLayout="dropdown"
            startMonth={new Date(2020, 0, 1)}
            endMonth={new Date(2035, 11, 1)}
            defaultMonth={parsedFrom ?? new Date()}
          />

          {/* Right column: quick month list (Jan–Dec), 2 columns */}
          <div className="border-l pl-3">
            <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase mb-1.5 px-1">
              Months
            </div>
            <div className="grid grid-cols-2 gap-0.5">
              {MONTH_LABELS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleMonthColumnClick(idx)}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs text-left transition-colors",
                    isMonthColumnActive(idx)
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
