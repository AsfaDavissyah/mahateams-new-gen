"use client";

import * as React from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/infra/utils";
import { formatMonthLabel } from "@/lib/attendance/attendance-report";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

type MonthPickerDropdownProps = {
  id?: string;
  /** Current value in "YYYY-MM" format */
  value: string;
  /** Called with the new "YYYY-MM" value when a month is picked */
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function MonthPickerDropdown({
  id,
  value,
  onChange,
  disabled = false,
}: MonthPickerDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(() =>
    Number(value.slice(0, 4))
  );

  // Derive the year grid from the latest value once the popover opens,
  // instead of syncing state inside an effect.
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setViewYear(Number(value.slice(0, 4)));
    }
    setOpen(nextOpen);
  };

  const selectedMonth = Number(value.slice(5, 7)) - 1;

  const select = (monthIndex: number) => {
    const month = String(monthIndex + 1).padStart(2, "0");
    onChange(`${viewYear}-${month}`);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            className="font-normal"
          />
        }
      >
        <CalendarIcon className="size-4 text-muted-foreground" />
        {formatMonthLabel(value)}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            aria-label="Tahun sebelumnya"
            onClick={() => setViewYear((y) => y - 1)}
            className="rounded-md p-1 hover:bg-muted"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-medium">{viewYear}</span>
          <button
            type="button"
            aria-label="Tahun berikutnya"
            onClick={() => setViewYear((y) => y + 1)}
            className="rounded-md p-1 hover:bg-muted"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {MONTHS.map((label, idx) => {
            const isSelected = idx === selectedMonth;
            return (
              <button
                key={label}
                type="button"
                onClick={() => select(idx)}
                className={cn(
                  "rounded-md px-2 py-1.5 text-sm transition-colors",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
