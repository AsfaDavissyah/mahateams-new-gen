"use client";

import { useState } from "react";
import { Building, Mail, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_STYLE } from "@/lib/signals/labels";
import { getMood } from "@/lib/signals/moods";
import {
  type DetailRecord,
  computeDetailStats,
  getDetailDateString,
} from "./detail-dialog-helpers";
import { DetailTodayTabs } from "./detail-today-tabs";
import { DetailStatsRecap } from "./detail-stats-recap";
import { DetailTimeline } from "./detail-timeline";

export type { DetailRecord };

type Props = {
  record: DetailRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  statusColor?: Record<string, string>;
  statusLabel?: Record<string, string>;
};

export function AttendanceDetailDialog({
  record,
  open,
  onOpenChange,
  statusColor = ATTENDANCE_STATUS_STYLE,
  statusLabel = ATTENDANCE_STATUS_LABEL,
}: Props) {
  const hasCheckIn = typeof record?.checkInLatitude === "number" && typeof record?.checkInLongitude === "number";
  const hasCheckOut = typeof record?.checkOutLatitude === "number" && typeof record?.checkOutLongitude === "number";

  const [activeMapTab, setActiveMapTab] = useState<"in" | "out">("in");
  const [prevRecordId, setPrevRecordId] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [detailScope, setDetailScope] = useState<"MONTH" | "ALL">("MONTH");
  const [detailRange, setDetailRange] = useState<{ from: string; to: string }>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { from: `${year}-${month}-01`, to: `${year}-${month}-${String(lastDay).padStart(2, "0")}` };
  });

  if (record && record.id !== prevRecordId) {
    setPrevRecordId(record.id);
    setActiveMapTab(hasCheckIn ? "in" : "out");
    setHistoryPage(1);
  }

  if (!record) return null;

  const mood = getMood(record.mood || record.user.currentMood);
  const hasTodayInfo = Boolean(
    record.checkInAt || record.checkOutAt || record.wfhPlan || record.wfhReport ||
    record.locationStudio || record.isManualCorrection || record.locationValidationStatus
  );

  const allRecords = record.recentHistory && record.recentHistory.length > 0
    ? record.recentHistory
    : [{
        id: record.id,
        attendanceDate: record.attendanceDate,
        workMode: record.workMode,
        status: record.status,
        checkInAt: record.checkInAt,
        checkOutAt: record.checkOutAt,
        lateMinutes: record.lateMinutes,
      }];

  const historyRecords = detailScope === "ALL"
    ? allRecords
    : allRecords.filter((r) => {
        const day = getDetailDateString(r.attendanceDate).slice(0, 10);
        return day >= detailRange.from && day <= detailRange.to;
      });
  const detailStats = computeDetailStats(historyRecords);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] sm:max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden p-0 gap-0 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 font-sans">
        <DialogHeader className="shrink-0 border-b border-zinc-100 dark:border-zinc-800/80 px-4 py-3.5 sm:px-6 sm:py-4 bg-white dark:bg-zinc-950">
          <DialogTitle className="text-lg font-bold flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
            <User className="size-5 text-indigo-600 dark:text-indigo-400" />
            User & Attendance Details
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
            Unified view of user profile, today&apos;s attendance status, statistical recap, and latest activity logs.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5">
          <div className="grid gap-4 sm:gap-6 text-sm min-w-0">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/60 p-3 sm:p-4 shadow-sm dark:shadow-lg min-w-0">
            <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between min-w-0">
              <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                <div className={`flex size-12 sm:size-16 shrink-0 items-center justify-center rounded-2xl border-2 shadow-inner text-2xl sm:text-3xl select-none ${mood.bgColor} ${mood.borderColor}`} title={mood.label}>
                  {mood.emoji}
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 min-w-0">
                    <h3 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-50 break-words">{record.user.name}</h3>
                    <Badge variant="outline" className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-[11px] text-zinc-500 dark:text-zinc-400 font-normal">
                      Mood: {mood.label}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-650 dark:text-zinc-400 min-w-0">
                    <span className="inline-flex items-center gap-1 min-w-0 break-all"><Mail className="size-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" /> {record.user.email}</span>
                    <span className="inline-flex items-center gap-1 min-w-0"><Building className="size-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" /> Home: {record.user.defaultStudio?.name || record.ownerStudio.name}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge className="border-blue-500/30 bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-semibold uppercase">{record.user.role}</Badge>
                    {record.user.memberStatus && <Badge className="border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-semibold uppercase">{record.user.memberStatus}</Badge>}
                    <Badge className="border-zinc-500/30 bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 text-[10px] font-semibold uppercase">{record.workMode}</Badge>
                    <Badge className={`text-[10px] font-semibold uppercase ${statusColor[record.status]}`}>{statusLabel[record.status] ?? record.status}</Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {hasTodayInfo && (
            <DetailTodayTabs
              record={record}
              hasCheckIn={hasCheckIn}
              hasCheckOut={hasCheckOut}
              activeMapTab={activeMapTab}
              onMapTabChange={setActiveMapTab}
            />
          )}

          <DetailStatsRecap
            record={record}
            detailStats={detailStats}
            detailScope={detailScope}
            detailRange={detailRange}
            onScopeChange={setDetailScope}
            onRangeChange={setDetailRange}
          />

          <DetailTimeline
            historyRecords={historyRecords}
            historyPage={historyPage}
            pageSize={5}
            onPageChange={setHistoryPage}
            statusColor={statusColor}
            statusLabel={statusLabel}
          />
          </div>
        </div>

        <div className="shrink-0 flex items-center justify-end border-t border-zinc-200 dark:border-zinc-800/80 px-4 py-3 sm:px-6 sm:py-4 bg-white dark:bg-zinc-950">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="h-9 px-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-50 rounded-xl transition-colors cursor-pointer">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
