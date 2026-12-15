import Link from "next/link";
import { Camera, ChevronRight, Clock3, FileText, History, Home } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { WfhForm } from "./wfh-form";
import { WfoJournalForm } from "./wfo-journal-form";
import { MissedCheckoutDashboardPrompt } from "@/components/widgets/missed-checkout-dashboard-prompt";
import type { MissedCheckoutPromptData } from "@/lib/attendance/missed-checkout";
import { ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_STYLE } from "@/lib/signals/labels";
import { cn } from "@/lib/infra/utils";

function formatTime(date: Date | null) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(date));
}

function formatFullDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "Asia/Jakarta" }).format(date);
}

type TodayRecord = {
  checkInAt: Date | null;
  checkOutAt: Date | null;
  status: string;
  wfhPlan?: string | null;
  wfhReport?: string | null;
} | null;

export function MemberCheckinCard({
  todayRecord,
  isWfhMode,
  isCheckoutLocked,
  checkoutAvailableTime,
  rulesWfoContent,
  rulesPlanContent,
  rulesReportContent,
  unresolvedMissedCheckout = null,
}: {
  todayRecord: TodayRecord;
  isWfhMode: boolean;
  isCheckoutLocked: boolean;
  checkoutAvailableTime: string | null;
  rulesWfoContent?: string;
  rulesPlanContent?: string;
  rulesReportContent?: string;
  unresolvedMissedCheckout?: MissedCheckoutPromptData | null;
}) {
  const isCheckInBlocked = Boolean(!todayRecord?.checkInAt && unresolvedMissedCheckout);
  return (
    <Card className="shadow-none flex flex-col">
      {isCheckInBlocked && <MissedCheckoutDashboardPrompt initialMissedRecord={unresolvedMissedCheckout} />}
      <div>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-zinc-900 dark:text-zinc-50">
            <div className="flex items-center gap-2">
              <Clock3 className="size-5 text-blue-700 dark:text-blue-400" />
              <span>Today&apos;s Attendance</span>
            </div>
            <Dialog>
              <DialogTrigger
                render={
                  <button type="button" className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer shrink-0 shadow-none">
                    <span>Rules & Info</span>
                    <ChevronRight className="size-3.5 text-zinc-500" />
                  </button>
                }
              />
              <DialogContent className="sm:max-w-md border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
                <DialogHeader>
                  <DialogTitle>WFO Check-in & Check-out Rules</DialogTitle>
                  <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                    Regulations for physical presence (Work From Office):
                  </DialogDescription>
                </DialogHeader>
                {rulesWfoContent ? (
                  <div className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400" dangerouslySetInnerHTML={{ __html: rulesWfoContent }} />
                ) : (
                  <div className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    <div>
                      <h4 className="font-bold text-zinc-900 dark:text-zinc-200">1. Late Limit</h4>
                      <p className="mt-0.5">Regular check-in is at <b>08:00 AM</b> with a grace period of <b>10 minutes</b> (08:10 AM). Checking in after this will be marked as Late.</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900 dark:text-zinc-200">2. Absent (Alpha) Threshold</h4>
                      <p className="mt-0.5">Employees who have not checked in by <b>12:00 PM (noon)</b> will automatically be marked as Absent (Alpha) for that day.</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-900 dark:text-zinc-200">3. Early Check-out Lock</h4>
                      <p className="mt-0.5">The check-out button is locked until the minimum work duration (8 hours from check-in) is met to prevent premature checkout.</p>
                    </div>
                    <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/50 p-2.5 border border-zinc-100 dark:border-zinc-800/80">
                      <h4 className="font-bold text-orange-700 dark:text-orange-400">Personal Matters & Early Checkout</h4>
                      <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">If you must leave early for urgent personal matters, you must compensate for the missing hours. The remaining minutes will be added to your time debt balance (Late Owed) to be replaced on another day.</p>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </CardTitle>
          <CardDescription className="text-zinc-500 dark:text-zinc-400">{formatFullDate(new Date())}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 grid-cols-3">
          <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-2.5 shadow-sm">
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Check-in</p>
            <p className="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">{formatTime(todayRecord?.checkInAt ?? null)}</p>
          </div>
          <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-2.5 shadow-sm">
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Check-out</p>
            <p className="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">{formatTime(todayRecord?.checkOutAt ?? null)}</p>
          </div>
          <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-2.5 shadow-sm">
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Status</p>
            <div className="mt-1">
              {todayRecord ? (
                <Badge className={cn("text-[10px] font-semibold px-1.5 py-0 border shadow-none", ATTENDANCE_STATUS_STYLE[todayRecord.status])}>
                  {ATTENDANCE_STATUS_LABEL[todayRecord.status] ?? todayRecord.status}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-[10px] px-1.5 py-0 shadow-none">
                  Absent
                </Badge>
              )}
            </div>
          </div>
        </CardContent>

        {isWfhMode && (
          <CardContent className="border-t border-zinc-100 dark:border-zinc-800 pt-3 mt-3">
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/50 dark:bg-zinc-900/10">
              <h3 className="text-xs font-semibold mb-2 text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
                <Home className="size-3.5 text-emerald-600" />
                WFH Attendance
              </h3>
              {isCheckInBlocked ? (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  Submit your missed check-out correction to unlock today&apos;s WFH check-in.
                </p>
              ) : (
                <WfhForm hasCheckedIn={!!todayRecord?.checkInAt} hasCheckedOut={!!todayRecord?.checkOutAt} checkInPlan={todayRecord?.wfhPlan} rulesPlanContent={rulesPlanContent} rulesReportContent={rulesReportContent} />
              )}
            </div>
          </CardContent>
        )}

        {!isWfhMode && todayRecord?.checkInAt && (
          <CardContent className="border-t border-zinc-100 dark:border-zinc-800 pt-3 mt-3">
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/50 dark:bg-zinc-900/10">
              <h3 className="text-xs font-semibold mb-2 text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5 font-sans">
                <FileText className="size-3.5 text-emerald-600" />
                Today&apos;s WFO Journal
              </h3>
              <WfoJournalForm initialJournal={todayRecord.wfhReport} hasCheckedIn={!!todayRecord?.checkInAt} hasCheckedOut={!!todayRecord?.checkOutAt} />
            </div>
          </CardContent>
        )}
      </div>

      <CardContent className="mt-auto pt-3 border-t border-zinc-150 dark:border-zinc-850 flex flex-wrap gap-2 justify-between">
        <Link href="/member/riwayat" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "flex items-center gap-1 text-xs")}>
          <History className="size-3.5" />
          History
        </Link>
        {!isWfhMode && (!todayRecord || !todayRecord.checkOutAt) && (
          isCheckInBlocked ? (
            <span aria-disabled="true" className={cn(buttonVariants({ variant: "default", size: "sm" }), "flex cursor-not-allowed items-center gap-1 text-xs bg-amber-100 dark:bg-amber-950/40 text-amber-850 dark:text-amber-300 border border-amber-200 dark:border-amber-900")}>
              <Camera className="size-3.5 text-amber-600" />
              Resolve Missed Check-out First
            </span>
          ) : todayRecord?.checkInAt && !todayRecord?.wfhReport?.trim() ? (
            <span aria-disabled="true" title="Please fill and save your Today's WFO Journal before checking out." className={cn(buttonVariants({ variant: "default", size: "sm" }), "flex cursor-not-allowed items-center gap-1 text-xs bg-amber-100 dark:bg-amber-950/40 text-amber-850 dark:text-amber-300 border border-amber-200 dark:border-amber-900")}>
              <FileText className="size-3.5 text-amber-600" />
              Fill WFO Journal First
            </span>
          ) : isCheckoutLocked ? (
            <span aria-disabled="true" title={`Check-out opens at ${checkoutAvailableTime}`} className={cn(buttonVariants({ variant: "default", size: "sm" }), "flex cursor-not-allowed items-center gap-1 text-xs bg-zinc-200 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400")}>
              <Camera className="size-3.5" />
              Locked {checkoutAvailableTime}
            </span>
          ) : (
            <Link href={todayRecord?.checkInAt ? "/login?action=checkout" : "/login"} className={cn(buttonVariants({ variant: "default", size: "sm" }), "flex items-center gap-1 text-xs bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-900 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 cursor-pointer")}>
              <Camera className="size-3.5" />
              {todayRecord?.checkInAt ? "Scan Out" : "Scan In"}
            </Link>
          )
        )}
      </CardContent>
    </Card>
  );
}
