"use client";

import { AlertCircle, BookOpen, CheckCircle, Clock, Edit2, Home, Trash2 } from "lucide-react";
import { ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_STYLE } from "@/lib/signals/labels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatWfhDate, formatWfhTime, getNonWorkingText, type WfhRecord } from "./wfh-helpers";

type Props = {
  record: WfhRecord;
  onEdit: (record: WfhRecord) => void;
  onDelete: (id: string) => void;
};

/** Single daily WFO/WFH work journal entry showing morning plan and EOD report. */
export function WfhJournalItem({ record, onEdit, onDelete }: Props) {
  const isWfh = record.workMode === "WFH";
  const hasCheckOut = !!record.checkOutAt;
  const isNonWorking = ["ALPHA", "SICK", "LEAVE", "PERMISSION"].includes(record.status);

  return (
    <div className="p-5 space-y-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {formatWfhDate(record.attendanceDate)}
          </span>
          <Badge
            variant="outline"
            className={`text-xs ${
              isWfh
                ? "bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-900"
                : "bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900"
            }`}
          >
            {record.workMode}
          </Badge>
          <Badge
            variant="outline"
            className={`text-xs ${ATTENDANCE_STATUS_STYLE[record.status] || "bg-zinc-100 text-zinc-800 border-zinc-200"}`}
          >
            {ATTENDANCE_STATUS_LABEL[record.status] || record.status}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 mr-2">
            <span className="flex items-center gap-1">
              <Clock className="size-3 text-zinc-400" />
              In: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{formatWfhTime(record.checkInAt)}</span>
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3 text-zinc-400" />
              Out: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{formatWfhTime(record.checkOutAt)}</span>
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(record)}
            className="size-8 rounded border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent"
            title={isNonWorking ? "Cannot edit journal on non-working days" : "Write/Edit Journal"}
            disabled={isNonWorking}
          >
            <Edit2 className="size-3.5 text-blue-600 dark:text-blue-400" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(record.id)}
            className="size-8 rounded border border-zinc-200 dark:border-zinc-800 hover:bg-red-50 hover:border-red-200 dark:hover:bg-red-950/20 disabled:opacity-30 disabled:hover:bg-transparent"
            title={isNonWorking ? "Cannot delete journal on non-working days" : "Delete Journal"}
            disabled={isNonWorking || (!record.wfhPlan && !record.wfhReport)}
          >
            <Trash2 className="size-3.5 text-red-600 dark:text-red-400" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-900/10 p-3.5 space-y-1.5">
          {isWfh ? (
            <>
              <h4 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <BookOpen className="size-3 text-zinc-400" />
                MORNING WORK PLAN
              </h4>
              {isNonWorking ? (
                record.wfhPlan ? (
                  <div className="space-y-2">
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">{record.wfhPlan}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-400 italic">
                      <AlertCircle className="size-3" /> Locked (Non-working day)
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400 dark:text-zinc-500 italic">No work plan required.</p>
                )
              ) : (
                <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                  {record.wfhPlan || "No work plan submitted."}
                </p>
              )}
            </>
          ) : (
            <>
              <h4 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <Home className="size-3 text-zinc-400" />
                ATTENDANCE LOCATION
              </h4>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                WFO attendance at <span className="font-semibold">{record.ownerStudio.name}</span>
              </p>
            </>
          )}
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-900/10 p-3.5 space-y-1.5">
          <h4 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
            <CheckCircle className="size-3 text-zinc-400" />
            {isWfh ? "END-OF-DAY REPORT" : "WFO JOURNAL / REPORT"}
          </h4>
          {isNonWorking ? (
            record.wfhReport ? (
              <div className="space-y-2">
                <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">{record.wfhReport}</p>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-400 italic">
                  <AlertCircle className="size-3" /> Locked (Non-working day)
                </span>
              </div>
            ) : (
              <p className="text-sm text-zinc-400 dark:text-zinc-500 italic">{getNonWorkingText(record.status)}</p>
            )
          ) : isWfh && !hasCheckOut ? (
            <div className="flex items-center gap-1.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 rounded px-2.5 w-fit">
              <AlertCircle className="size-3.5" />
              In Progress / Not Checked Out
            </div>
          ) : (
            <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
              {record.wfhReport || (isWfh ? "No end-of-day report submitted." : "No WFO journal submitted.")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
