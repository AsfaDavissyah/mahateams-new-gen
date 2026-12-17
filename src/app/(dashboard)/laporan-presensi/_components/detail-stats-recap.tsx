"use client";

import { useState } from "react";
import { BarChart3, Briefcase, Calendar, CheckCircle2 } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { RangePicker } from "@/components/shared/filters/range-picker";
import { type DetailRecord, formatDetailDate } from "./detail-dialog-helpers";

type DetailStats = { total: number; onTime: number; late: number; sick: number; permission: number; alpha: number; wfh: number };

export function DetailStatsRecap({
  record,
  detailStats,
  detailScope,
  detailRange,
  onScopeChange,
  onRangeChange,
}: {
  record: DetailRecord;
  detailStats: DetailStats;
  detailScope: "MONTH" | "ALL";
  detailRange: { from: string; to: string };
  onScopeChange: (scope: "MONTH" | "ALL") => void;
  onRangeChange: (range: { from: string; to: string }) => void;
}) {
  const [selectedBarKey, setSelectedBarKey] = useState<string | null>(null);
  const segments = [
    { key: "onTime", label: "On Time", count: detailStats.onTime, barCls: "bg-emerald-500 hover:bg-emerald-400", dotCls: "bg-emerald-500", textCls: "text-emerald-600 dark:text-emerald-400" },
    { key: "late", label: "Late", count: detailStats.late, barCls: "bg-orange-500 hover:bg-orange-400", dotCls: "bg-orange-500", textCls: "text-orange-600 dark:text-orange-400" },
    { key: "sick", label: "Sick", count: detailStats.sick, barCls: "bg-purple-500 hover:bg-purple-400", dotCls: "bg-purple-500", textCls: "text-purple-600 dark:text-purple-400" },
    { key: "permission", label: "Permission", count: detailStats.permission, barCls: "bg-amber-400 hover:bg-amber-300", dotCls: "bg-amber-400", textCls: "text-amber-600 dark:text-amber-400" },
    { key: "alpha", label: "Alpha", count: detailStats.alpha, barCls: "bg-red-500 hover:bg-red-400", dotCls: "bg-red-500", textCls: "text-red-600 dark:text-red-400" },
    { key: "wfh", label: "WFH", count: detailStats.wfh, barCls: "bg-sky-500 hover:bg-sky-400", dotCls: "bg-sky-500", textCls: "text-sky-600 dark:text-sky-400" },
  ];

  const legendItems = [
    { label: "Total", count: detailStats.total, dotCls: "bg-blue-500", textCls: "text-blue-600 dark:text-blue-400" },
    ...segments,
  ];

  const selectedSegment = segments.find((s) => s.key === selectedBarKey && s.count > 0);

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 sm:p-4 space-y-4 shadow-xs min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-3 min-w-0">
        <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 min-w-0">
          <BarChart3 className="size-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          Recap Statistic Attendance
        </h4>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
          <div className="flex flex-1 sm:flex-initial items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-0.5 shadow-xs">
            {(["MONTH", "ALL"] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => onScopeChange(sc)}
                className={`flex-1 sm:flex-initial h-8 sm:h-7 px-2.5 text-xs font-semibold rounded-md transition-all duration-150 cursor-pointer ${
                  detailScope === sc
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs border border-zinc-200/50 dark:border-zinc-700"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                {sc === "MONTH" ? "Period" : "All Time"}
              </button>
            ))}
          </div>
          {detailScope === "MONTH" && (
            <RangePicker from={detailRange.from} to={detailRange.to} onChange={({ from, to }) => { if (from && to) onRangeChange({ from, to }); }} align="end" />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-3 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">Total Attendance</p>
            <p className="text-xl sm:text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
              {detailStats.total} <span className="text-xs font-normal text-zinc-400 dark:text-zinc-500">days</span>
            </p>
          </div>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400"><Calendar className="size-4" /></div>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-3 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">Workday Balance</p>
            <p className="text-lg sm:text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
              {typeof record.user.workDayBalance === "number" ? (record.user.workDayBalance > 0 ? `+${record.user.workDayBalance} Days` : `${record.user.workDayBalance} Days`) : "0 Days"}
            </p>
          </div>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="size-4" /></div>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-3 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">Annual Leave Balance</p>
            <p className="text-xl sm:text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400 mt-0.5">{record.user.memberStatus === "TEAM" ? `${record.user.annualLeaveBalance ?? 12} Days` : "-"}</p>
          </div>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400"><Briefcase className="size-4" /></div>
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">Attendance Status Ratio</span>
          <span className="tabular-nums shrink-0">{detailStats.total} Total Records</span>
        </div>
        <div className="h-7 w-full rounded-full bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200 dark:border-zinc-800/90 flex overflow-hidden shadow-inner gap-0.5">
          {detailStats.total === 0 ? (
            <div className="w-full h-full rounded-full bg-zinc-200/50 dark:bg-zinc-800/40 flex items-center justify-center text-[11px] text-zinc-400 dark:text-zinc-500 font-medium italic">
              No attendance data accumulated for this period
            </div>
          ) : (
            segments.filter((s) => s.count > 0).map((seg) => (
              <HoverCard key={seg.key}>
                <HoverCardTrigger
                  render={
                    <button
                      type="button"
                      aria-label={`${seg.label}: ${seg.count} days (${((seg.count / detailStats.total) * 100).toFixed(1)}%)`}
                      onClick={() => setSelectedBarKey((prev) => (prev === seg.key ? null : seg.key))}
                      style={{ width: `${(seg.count / detailStats.total) * 100}%` }}
                      className={`h-full ${seg.barCls} transition-all duration-200 first:rounded-l-full last:rounded-r-full relative cursor-pointer ${selectedBarKey === seg.key ? "ring-2 ring-zinc-900 dark:ring-white ring-offset-1" : ""}`}
                    />
                  }
                />
                <HoverCardContent side="top" align="center" className="w-auto px-3 py-1.5 text-xs font-sans">
                  <span className={`font-semibold ${seg.textCls}`}>{seg.label}:</span> {seg.count} days ({((seg.count / detailStats.total) * 100).toFixed(1)}%)
                </HoverCardContent>
              </HoverCard>
            ))
          )}
        </div>
        {selectedSegment && detailStats.total > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1 text-xs tabular-nums">
            <span className={`size-2 rounded-full ${selectedSegment.dotCls}`} />
            <span className={`font-semibold ${selectedSegment.textCls}`}>{selectedSegment.label}:</span>
            <span>{selectedSegment.count} days ({((selectedSegment.count / detailStats.total) * 100).toFixed(1)}%)</span>
          </div>
        )}
      </div>

      <div className="pt-1 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {legendItems.map((item) => {
          const pct = detailStats.total > 0 && item.label !== "Total" ? ((item.count / detailStats.total) * 100).toFixed(0) : null;
          return (
            <HoverCard key={item.label}>
              <HoverCardTrigger
                render={
                  <div className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-2 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer hover:scale-[1.03]">
                    <span className={`size-2.5 rounded-full ${item.dotCls} shrink-0 shadow-sm`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 truncate">{item.label}</p>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className={`text-xs font-bold ${item.textCls}`}>{item.count}</span>
                        {pct !== null && <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-medium">({pct}%)</span>}
                      </div>
                    </div>
                  </div>
                }
              />
              <HoverCardContent side="top" align="center" className="w-auto px-3 py-1.5 text-xs font-sans">
                <span className="font-semibold">{item.label}:</span> {item.count} {item.count === 1 ? "day" : "days"} {pct !== null ? `(${pct}% of total)` : ""}
              </HoverCardContent>
            </HoverCard>
          );
        })}
      </div>

      {record.user.internProfile && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 mt-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Intern Profile</h4>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <span>Program: <b className="text-zinc-900 dark:text-zinc-100">{record.user.internProfile.program}</b></span>
            <span>Institution: <b className="text-zinc-900 dark:text-zinc-100">{record.user.internProfile.institution}</b></span>
            <span>Period: <b className="text-zinc-900 dark:text-zinc-100">{formatDetailDate(record.user.internProfile.startDate)} - {formatDetailDate(record.user.internProfile.endDate)}</b></span>
            <span>Mentor: <b className="text-zinc-900 dark:text-zinc-100">{record.user.internProfile.mentorName || "No mentor assigned"}</b></span>
          </div>
        </div>
      )}

      {record.user.notes && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 mt-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Admin Notes</h4>
          <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">{record.user.notes}</p>
        </div>
      )}
    </div>
  );
}
