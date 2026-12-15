"use client";

import Link from "next/link";
import { AlertCircle, Building2, CheckCircle2, FileEdit, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getMood } from "@/lib/signals/moods";
import { cn } from "@/lib/infra/utils";
import { isMissedCheckout, MISSED_CHECKOUT_HINT, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";
import {
  type AttendanceRecordItem,
  formatFullDate,
  formatTime,
  isCorrectionEligible,
  statusBadgeStyle,
  statusLabel,
} from "./riwayat-helpers";

export function RiwayatDetailSheet({
  open,
  onOpenChange,
  record,
  maxCorrectionDays,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: AttendanceRecordItem | null;
  maxCorrectionDays: number;
}) {
  const badgeConfig = record
    ? statusBadgeStyle[record.status] ?? {
        badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
        dotClass: "bg-zinc-400",
      }
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 overflow-y-auto border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        {record && (
          <div className="flex flex-col h-full">
            <SheetHeader className="p-6 border-b border-zinc-100 dark:border-zinc-800/80">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={cn("text-xs font-bold px-2.5 py-0.5 rounded-full", badgeConfig?.badgeClass)}>
                  <span className={cn("size-1.5 rounded-full mr-1.5", badgeConfig?.dotClass)} />
                  {statusLabel[record.status] ?? record.status}
                </Badge>
                <Badge variant="outline" className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold">
                  {record.workMode}
                </Badge>
              </div>
              <SheetTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-2">
                {formatFullDate(record.attendanceDate)}
              </SheetTitle>
              <SheetDescription className="text-xs text-zinc-500">
                Detailed attendance session log and studio verification data.
              </SheetDescription>
            </SheetHeader>

            <div className="p-6 space-y-5 flex-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                  <span className="text-[10px] uppercase font-bold text-zinc-400">Check-in Time</span>
                  <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 font-mono mt-1">{formatTime(record.checkInAt)}</p>
                  {record.lateMinutes > 0 ? (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 mt-0.5">
                      <AlertCircle className="size-2.5" />
                      {record.lateMinutes} mins late
                    </span>
                  ) : (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="size-2.5" />
                      On Time
                    </span>
                  )}
                </div>
                <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                  <span className="text-[10px] uppercase font-bold text-zinc-400">Check-out Time</span>
                  <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 font-mono mt-1">{formatTime(record.checkOutAt)}</p>
                  {record.earlyCheckoutMinutes > 0 ? (
                    <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold mt-0.5 block">{record.earlyCheckoutMinutes} mins early</span>
                  ) : isMissedCheckout(record) ? (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5 block">
                      {MISSED_CHECKOUT_LABEL} ({MISSED_CHECKOUT_HINT})
                    </span>
                  ) : (
                    <span className="text-[10px] text-zinc-400 mt-0.5 block">{record.checkOutAt ? "Completed" : "Not checked out"}</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Studio & Location</h4>
                <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 flex items-center gap-1.5"><Building2 className="size-3.5 text-zinc-400" />Owner Studio:</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">{record.ownerStudio.name}</span>
                  </div>
                  {record.locationStudio && (
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 flex items-center gap-1.5"><MapPin className="size-3.5 text-zinc-400" />Scanned Studio:</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{record.locationStudio.name}</span>
                    </div>
                  )}
                  {record.distanceMeters != null && (
                    <div className="flex items-center justify-between pt-1 border-t border-zinc-100 dark:border-zinc-800">
                      <span className="text-zinc-500">GPS Proximity:</span>
                      <span className="font-mono text-zinc-700 dark:text-zinc-300">{Math.round(record.distanceMeters)}m from studio</span>
                    </div>
                  )}
                </div>
              </div>

              {record.mood && (() => {
                const moodDef = getMood(record.mood);
                return (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Shared Mood</h4>
                    <div className={cn("p-3 rounded-xl border flex items-start gap-2.5", moodDef.bgColor, moodDef.borderColor)}>
                      <span className="text-xl leading-none">{moodDef.emoji}</span>
                      <div>
                        <p className={cn("text-xs font-bold", moodDef.textColor)}>{moodDef.label}</p>
                        {record.moodNote && <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5 italic">&ldquo;{record.moodNote}&rdquo;</p>}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {(record.wfhPlan || record.wfhReport) && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">WFH Deliverables</h4>
                  <div className="p-3.5 rounded-xl border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 space-y-2 text-xs">
                    {record.wfhPlan && (
                      <div>
                        <span className="font-bold text-blue-900 dark:text-blue-200 block mb-0.5">Plan / Agenda:</span>
                        <p className="text-zinc-700 dark:text-zinc-300">{record.wfhPlan}</p>
                      </div>
                    )}
                    {record.wfhReport && (
                      <div className="pt-2 border-t border-blue-200/40 dark:border-blue-900/40">
                        <span className="font-bold text-blue-900 dark:text-blue-200 block mb-0.5">Work Report:</span>
                        <p className="text-zinc-700 dark:text-zinc-300">{record.wfhReport}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/20">
              {isCorrectionEligible(record, maxCorrectionDays) ? (
                <Link href={`/member/corrections?recordId=${record.id}`} className={cn(buttonVariants({ variant: "default" }), "w-full h-10 font-bold text-xs cursor-pointer shadow-sm flex items-center justify-center gap-2")}>
                  <FileEdit className="size-4" />
                  <span>Request Correction for this Record</span>
                </Link>
              ) : (
                <div className="text-center text-xs text-zinc-400 italic">
                  Correction window closed (older than {maxCorrectionDays} days).
                </div>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
