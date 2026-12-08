"use client";

import { Badge } from "@/components/ui/badge";
import {
  DAY_LABELS_DISPLAY,
  DISPLAY_ORDER,
  WEEK_START_OPTIONS,
  type DayRule,
} from "./workday-types";

type Props = {
  rules: DayRule[];
  weekStart: number;
  requiredDays: number;
  monthLabel: string;
  onToggleDay: (idx: number) => void;
  onWeekStartChange: (day: number) => void;
};

/** Interactive weekly workday toggles plus week-start and monthly count summary cards. */
export function WorkdayRulesGrid({
  rules,
  weekStart,
  requiredDays,
  monthLabel,
  onToggleDay,
  onWeekStartChange,
}: Props) {
  return (
    <>
      <div id="sub-weekly-workdays" className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-none scroll-mt-24">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Weekly Workdays</span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Click to cycle: <span className="font-medium text-zinc-700 dark:text-zinc-300">Off</span> →{" "}
            <span className="font-medium text-zinc-900 dark:text-zinc-50">Required</span> →{" "}
            <span className="font-medium text-amber-600 dark:text-amber-400">Optional</span> → Off
          </p>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {rules.map((rule, idx) => {
            const label = DAY_LABELS_DISPLAY[idx];
            const isOptional = rule.isWorkday && rule.isOptional;
            const isRequired = rule.isWorkday && !rule.isOptional;

            return (
              <button
                key={rule.dayOfWeek}
                type="button"
                onClick={() => onToggleDay(idx)}
                className={`relative flex flex-col items-center justify-center rounded-xl border-2 size-14 text-xs font-bold transition-all cursor-pointer ${
                  isRequired
                    ? "border-zinc-900 bg-zinc-900 dark:border-zinc-100 dark:bg-zinc-100 text-white dark:text-zinc-950"
                    : isOptional
                      ? "border-amber-400 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-400"
                }`}
                title={isRequired ? "Required" : isOptional ? "Optional" : "Off"}
              >
                {label}
                {isOptional && (
                  <span className="absolute -top-1.5 -right-1.5 text-[9px] bg-amber-400 text-white rounded-full px-1 leading-tight font-medium">
                    opt
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full bg-zinc-900 dark:bg-zinc-100" />
            Required:{" "}
            {rules
              .filter((r) => r.isWorkday && !r.isOptional)
              .map((r) => DAY_LABELS_DISPLAY[DISPLAY_ORDER.indexOf(r.dayOfWeek)])
              .join(", ") || "-"}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full bg-amber-400" />
            Optional:{" "}
            {rules
              .filter((r) => r.isWorkday && r.isOptional)
              .map((r) => DAY_LABELS_DISPLAY[DISPLAY_ORDER.indexOf(r.dayOfWeek)])
              .join(", ") || "-"}
          </span>
        </div>
        {rules.some((r) => r.isOptional) && (
          <p className="mt-3 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
            💡 Optional days count as present if attended, but are not marked as absent (alpha) if missed.
          </p>
        )}
      </div>

      <div id="sub-week-start" className="grid gap-4 sm:grid-cols-2 scroll-mt-24">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-none">
          <div className="mb-4">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Week Starts On</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Used for weekly reports</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {WEEK_START_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onWeekStartChange(opt.value)}
                className={`rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  weekStart === opt.value
                    ? "border-zinc-900 bg-zinc-900 dark:border-zinc-100 dark:bg-zinc-100 text-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-none">
          <div className="mb-4">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Monthly Workday Count</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">How to calculate total workdays per month</p>
          </div>
          <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 p-3 cursor-default">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Calendar-based</span>
              <Badge className="text-[10px] bg-emerald-500 text-white border-0">Active</Badge>
            </div>
            <p className="text-xs text-emerald-700 dark:text-emerald-400">Dynamically calculate required days in each month</p>
            <p className="mt-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {monthLabel}: {requiredDays} required days
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
