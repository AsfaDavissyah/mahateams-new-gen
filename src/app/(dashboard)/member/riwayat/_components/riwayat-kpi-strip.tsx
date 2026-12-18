"use client";

import { CalendarCheck2, CheckCheck, Clock3, Scale } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { cn } from "@/lib/infra/utils";
import type { MonthlyStats } from "./riwayat-helpers";

export function RiwayatKpiStrip({ stats, isPending }: { stats: MonthlyStats; isPending: boolean }) {
  return (
    <section className="rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 bg-white/70 dark:bg-zinc-900/70 p-1 shadow-sm backdrop-blur-md">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/60 dark:divide-zinc-800/60 [&>*:nth-child(odd)]:border-r lg:[&>*:nth-child(odd)]:border-r-0 [&>*:nth-child(odd)]:border-zinc-200/60 dark:[&>*:nth-child(odd)]:border-zinc-800/60">
        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Total Logged</span>
            <CalendarCheck2 className="size-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-baseline gap-1.5">
              <span>{stats.total}</span>
              <span className="text-sm font-normal text-zinc-500">Days</span>
              {isPending && <LoadingSpinner size={14} className="text-zinc-400 ml-1" />}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {stats.wfh} WFH • {stats.total - stats.wfh} WFO
            </p>
          </div>
        </div>

        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>On-Time Rate</span>
            <CheckCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
              {stats.onTimeRate}%
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {stats.onTime} of {stats.total} on-time days
            </p>
          </div>
        </div>

        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Late Time</span>
            <Clock3 className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight">
              {stats.totalLateMinutes} <span className="text-sm font-normal text-zinc-500">Mins</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {stats.late} late day{stats.late !== 1 ? "s" : ""} recorded
            </p>
          </div>
        </div>

        <div className="p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <span>Workday Balance</span>
            <Scale className="size-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div className="mt-3">
            <div className={cn("text-2xl sm:text-3xl font-extrabold tracking-tight", stats.workDayBalance >= 0 ? "text-violet-600 dark:text-violet-400" : "text-rose-600 dark:text-rose-400")}>
              {stats.workDayBalance >= 0 ? `+${stats.workDayBalance}` : stats.workDayBalance}{" "}
              <span className="text-sm font-normal text-zinc-500">Days</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Extra & replacement days balance</p>
          </div>
        </div>
      </div>
    </section>
  );
}
