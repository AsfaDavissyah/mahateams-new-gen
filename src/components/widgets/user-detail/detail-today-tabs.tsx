"use client";

import { AlertCircle, Calendar, Clock, FileText, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type DetailRecord, formatDetailTime, formatDetailTimestamp } from "./detail-dialog-helpers";
import { DetailLocationTab } from "./detail-location";
import { isMissedCheckout, MISSED_CHECKOUT_HINT, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";

export function DetailTodayTabs({
  record,
  hasCheckIn,
  hasCheckOut,
  activeMapTab,
  onMapTabChange,
}: {
  record: DetailRecord;
  hasCheckIn: boolean;
  hasCheckOut: boolean;
  activeMapTab: "in" | "out";
  onMapTabChange: (tab: "in" | "out") => void;
}) {
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
        <Calendar className="size-4 text-indigo-600 dark:text-indigo-400" />
        Today&apos;s Info Status & Logs
      </h4>
      <Tabs defaultValue="summary" className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-auto group-data-horizontal/tabs:h-auto bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg">
          <TabsTrigger value="summary" className="h-auto min-h-9 py-1.5 text-[11px] sm:text-xs font-semibold cursor-pointer">
            <span className="sm:hidden">Summary</span>
            <span className="hidden sm:inline">Summary &amp; Journal</span>
          </TabsTrigger>
          <TabsTrigger value="location" className="h-auto min-h-9 py-1.5 text-[11px] sm:text-xs font-semibold cursor-pointer">
            <span className="sm:hidden">Location</span>
            <span className="hidden sm:inline">Location &amp; Geofence</span>
          </TabsTrigger>
          <TabsTrigger value="logs" className="h-auto min-h-9 py-1.5 text-[11px] sm:text-xs font-semibold cursor-pointer">
            <span className="sm:hidden">Audit</span>
            <span className="hidden sm:inline">Audit Logs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="space-y-4 pt-3">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-4 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between text-zinc-400 dark:text-zinc-500">
                <span className="text-[10px] font-bold uppercase tracking-wider">Check-in</span>
                <Clock className="size-4 text-emerald-600 dark:text-emerald-500" />
              </div>
              <span className="mt-2 block text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{formatDetailTime(record.checkInAt)}</span>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-4 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between text-zinc-400 dark:text-zinc-500">
                <span className="text-[10px] font-bold uppercase tracking-wider">Check-out</span>
                <Clock className="size-4 text-blue-600 dark:text-blue-500" />
              </div>
              {isMissedCheckout(record) ? (
                <div className="mt-2">
                  <span className="block text-sm font-bold text-amber-600 dark:text-amber-400">{MISSED_CHECKOUT_LABEL}</span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{MISSED_CHECKOUT_HINT}</span>
                </div>
              ) : (
                <span className="mt-2 block text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400">{formatDetailTime(record.checkOutAt)}</span>
              )}
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-4 flex flex-col justify-between shadow-sm col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between text-zinc-400 dark:text-zinc-500">
                <span className="text-[10px] font-bold uppercase tracking-wider">Punctuality Status</span>
                <AlertCircle className="size-4 text-amber-600 dark:text-amber-500" />
              </div>
              <div className="mt-2">
                {record.lateMinutes > 0 ? (
                  <span className="text-sm font-bold text-amber-600 dark:text-amber-400">Late by {record.lateMinutes} mins</span>
                ) : (
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">On Time</span>
                )}
              </div>
            </div>
          </div>

          {(record.wfhPlan || record.wfhReport) && (
            <div className="space-y-3 pt-2">
              {record.wfhPlan && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40 p-4 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                    <FileText className="size-3.5 text-blue-600" /> Morning Work Plan (WFH/WFO Plan)
                  </p>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">{record.wfhPlan}</p>
                </div>
              )}
              {record.wfhReport && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40 p-4 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                    <FileText className="size-3.5 text-emerald-600" /> Evening Work Journal / Accomplishments
                  </p>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">{record.wfhReport}</p>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        <DetailLocationTab
          record={record}
          hasCheckIn={hasCheckIn}
          hasCheckOut={hasCheckOut}
          activeMapTab={activeMapTab}
          onMapTabChange={onMapTabChange}
        />

        <TabsContent value="logs" className="space-y-4 pt-3">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-4 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 border-b pb-2">
              <ShieldCheck className="size-4 text-violet-600" /> Correction & Audit Logs
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
              <div>
                <span className="text-xs text-zinc-400 block font-medium">Manual Correction</span>
                <div className="mt-1">
                  <Badge variant={record.isManualCorrection ? "secondary" : "outline"} className="text-[10px] font-semibold">
                    {record.isManualCorrection ? "Yes (Corrected)" : "No (Normal)"}
                  </Badge>
                </div>
              </div>
              <div>
                <span className="text-xs text-zinc-400 block font-medium">Created By</span>
                <span className="font-semibold text-zinc-850 dark:text-zinc-200 mt-1 block">{record.createdBy?.name || "System"}</span>
              </div>
              <div>
                <span className="text-xs text-zinc-400 block font-medium">Created At</span>
                <span className="text-zinc-700 dark:text-zinc-300 mt-1 block">{formatDetailTimestamp(record.createdAt)}</span>
              </div>
              <div>
                <span className="text-xs text-zinc-400 block font-medium">Updated At</span>
                <span className="text-zinc-700 dark:text-zinc-300 mt-1 block">{formatDetailTimestamp(record.updatedAt)}</span>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
