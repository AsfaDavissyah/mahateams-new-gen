"use client";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { MONTH_NAMES } from "./calendar-types";

type Props = {
  year: number;
  month: number;
  isSuperAdmin: boolean;
  isSyncPending: boolean;
  activeStudioId?: string;
  prevMonthKey: string;
  nextMonthKey: string;
  onSyncHolidays: () => void;
};

/** Header action toolbar for syncing national holidays and switching calendar months. */
export function CalendarToolbar({
  year,
  month,
  isSuperAdmin,
  isSyncPending,
  activeStudioId,
  prevMonthKey,
  nextMonthKey,
  onSyncHolidays,
}: Props) {
  const studioQuery = activeStudioId ? `&studioId=${activeStudioId}` : "";

  return (
    <div className="flex items-center gap-2">
      {isSuperAdmin && (
        <Button
          variant="outline"
          size="sm"
          onClick={onSyncHolidays}
          disabled={isSyncPending}
          className="h-8 text-xs flex items-center gap-1 border-blue-200 hover:bg-blue-50 text-blue-700 dark:border-blue-900 dark:hover:bg-blue-950/30 dark:text-blue-400"
        >
          {isSyncPending ? <LoadingSpinner size={12} /> : <RefreshCw className="size-3" />}
          Sync Calendar
        </Button>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <Input
          type="date"
          title="Pick Date"
          onChange={(e) => {
            const val = e.target.value;
            if (val) {
              window.location.href = `?month=${val.slice(0, 7)}${studioQuery}`;
            }
          }}
          className="h-8 w-32 text-xs border-zinc-200 dark:border-zinc-800"
        />

        <select
          value={String(month).padStart(2, "0")}
          onChange={(e) => {
            window.location.href = `?month=${year}-${e.target.value}${studioQuery}`;
          }}
          className="h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-2 text-xs focus:outline-none"
        >
          {MONTH_NAMES.map((name, idx) => (
            <option key={idx} value={String(idx + 1).padStart(2, "0")}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={String(year)}
          onChange={(e) => {
            const monthStr = String(month).padStart(2, "0");
            window.location.href = `?month=${e.target.value}-${monthStr}${studioQuery}`;
          }}
          className="h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-2 text-xs focus:outline-none"
        >
          {Array.from({ length: 11 }).map((_, i) => {
            const y = new Date().getFullYear() - 5 + i;
            return (
              <option key={y} value={String(y)}>
                {y}
              </option>
            );
          })}
        </select>

        <a
          href={`?month=${prevMonthKey}${studioQuery}`}
          className={buttonVariants({ variant: "outline", size: "icon", className: "h-8 w-8" })}
          aria-label="Previous month"
        >
          <ChevronLeft className="size-4" />
        </a>
        <a
          href={`?month=${nextMonthKey}${studioQuery}`}
          className={buttonVariants({ variant: "outline", size: "icon", className: "h-8 w-8" })}
          aria-label="Next month"
        >
          <ChevronRight className="size-4" />
        </a>
      </div>
    </div>
  );
}
