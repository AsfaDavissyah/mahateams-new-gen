"use client";

import { Briefcase, CalendarDays, Home, UsersRound } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";

export function ScheduleKpiStrip({
  usersCount,
  selectedStudioId,
  wfoCount,
  wfhCount,
  eventsCount,
  isPending,
}: {
  usersCount: number;
  selectedStudioId: string;
  wfoCount: number;
  wfhCount: number;
  eventsCount: number;
  isPending: boolean;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-900/40 p-1 shadow-xs backdrop-blur-sm">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/60 dark:divide-zinc-800/60 [&>*:nth-child(odd)]:border-r lg:[&>*:nth-child(odd)]:border-r-0 [&>*:nth-child(odd)]:border-zinc-200/60 dark:[&>*:nth-child(odd)]:border-zinc-800/60">
        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Team Members</span>
            <UsersRound className="size-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-baseline gap-1.5">
              <span>{usersCount}</span>
              <span className="text-sm font-normal text-zinc-500">Active</span>
              {isPending && <LoadingSpinner size={14} className="text-zinc-400 ml-1" />}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {selectedStudioId === "all" ? "Across all studios" : "In selected studio"}
            </p>
          </div>
        </div>

        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Required WFO</span>
            <CalendarDays className="size-4 text-zinc-700 dark:text-zinc-300" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              {wfoCount} <span className="text-sm font-normal text-zinc-500">Days</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Standard in-studio workdays</p>
          </div>
        </div>

        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Scheduled WFH</span>
            <Home className="size-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight">
              {wfhCount} <span className="text-sm font-normal text-zinc-500">Days</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Approved remote workdays</p>
          </div>
        </div>

        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Events & Off-Days</span>
            <Briefcase className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight">
              {eventsCount} <span className="text-sm font-normal text-zinc-500">Events</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Holidays & special rules</p>
          </div>
        </div>
      </div>
    </section>
  );
}
