"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { MissedCheckoutContext } from "@/components/widgets/missed-checkout-context";
import { timeToMinutes } from "@/lib/attendance/attendance-time";
import type { MissedCheckoutPromptData } from "@/lib/attendance/missed-checkout";
import { submitMissedCheckoutCorrectionAction } from "@/app/(dashboard)/member/corrections/_actions/submit-missed-checkout";

type SubmitResult = {
  nextMissedRecord?: MissedCheckoutPromptData | null;
  redirectUrl?: string;
  warning?: string;
  info?: string;
  message?: string;
};

type Props = {
  missedRecord: MissedCheckoutPromptData | null;
  autoCheckIn?: { action?: string; latitude: number; longitude: number } | null;
  submitLabel?: string;
  onSuccess: (result: SubmitResult) => void;
};

export function MissedCheckoutCorrectionDialog({ missedRecord, ...rest }: Props) {
  if (!missedRecord) return null;
  return <MissedCheckoutDialogForm key={missedRecord.recordId} missedRecord={missedRecord} {...rest} />;
}

function MissedCheckoutDialogForm({
  missedRecord,
  autoCheckIn,
  submitLabel,
  onSuccess,
}: Omit<Props, "missedRecord"> & { missedRecord: MissedCheckoutPromptData }) {
  const [checkOutTime, setCheckOutTime] = useState(missedRecord.defaultCheckOutTime);
  const [reason, setReason] = useState("");
  const [reportText, setReportText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const durationMinutes =
    timeToMinutes(checkOutTime, "16:00") - timeToMinutes(missedRecord.checkInTime, "08:00");
  const minHoursLabel = (missedRecord.scheduledDurationMinutes / 60).toFixed(
    missedRecord.scheduledDurationMinutes % 60 === 0 ? 0 : 1,
  );
  const isDurationShort = durationMinutes < missedRecord.scheduledDurationMinutes;
  const reportLabel = missedRecord.workMode === "WFH" ? "WFH Work Report" : "WFO Work Journal";

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isDurationShort) {
      setErrorMsg(`Check-out must be at least ${minHoursLabel}h after check-in (${missedRecord.checkInTime}).`);
      return;
    }
    if (missedRecord.needsReport && !reportText.trim()) {
      setErrorMsg(`${reportLabel} is required.`);
      return;
    }
    if (!reason.trim()) {
      setErrorMsg("Reason is required.");
      return;
    }

    startTransition(async () => {
      const res = await submitMissedCheckoutCorrectionAction({
        recordId: missedRecord.recordId,
        proposedCheckOutTime: checkOutTime,
        reason,
        wfhReport: missedRecord.needsReport ? reportText : undefined,
        autoCheckIn: autoCheckIn ?? undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error || "Failed to submit check-out correction.");
        return;
      }

      onSuccess({
        nextMissedRecord: res.nextMissedRecord,
        redirectUrl: res.redirectUrl,
        warning: res.warning,
        info: res.info,
        message: res.message,
      });
    });
  };

  return (
    <Dialog open={Boolean(missedRecord)} onOpenChange={() => {}}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto p-4 sm:p-6 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
      >
        <DialogHeader className="space-y-1.5 text-left">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-5 shrink-0" />
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">
              Missed Check-out Correction Required
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-zinc-600 dark:text-zinc-400">
            You forgot to check out on your previous workday. Submit your check-out time correction to continue today&apos;s check-in.
          </DialogDescription>
        </DialogHeader>

        <MissedCheckoutContext missedRecord={missedRecord} minHoursLabel={minHoursLabel} />

        <form onSubmit={handleSubmit} className="grid gap-3.5">
          <div className="grid gap-1.5">
            <Label htmlFor="missed-checkout-time" className="text-xs font-semibold">
              Check-out Time <span className="text-red-500">*</span>
            </Label>
            <Input
              id="missed-checkout-time"
              type="time"
              required
              disabled={isPending}
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
              className="min-h-11 tabular-nums"
            />
            <p className={`text-[11px] tabular-nums ${isDurationShort ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
              Duration: {Math.max(0, Math.floor(durationMinutes / 60))}h {Math.max(0, durationMinutes % 60)}m (minimum {minHoursLabel}h)
            </p>
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="missed-report" className="text-xs font-semibold">
                {reportLabel} {!missedRecord.existingReport && <span className="text-red-500">*</span>}
              </Label>
              {missedRecord.existingReport && (
                <Badge variant="outline" className="text-[10px] text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900 gap-1">
                  <CheckCircle2 className="size-3" />
                  Saved
                </Badge>
              )}
            </div>
            {missedRecord.existingReport ? (
              <Textarea id="missed-report" readOnly rows={3} value={missedRecord.existingReport} className="text-xs bg-zinc-50 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-300 resize-none" />
            ) : (
              <Textarea id="missed-report" required disabled={isPending} rows={3} value={reportText} onChange={(e) => setReportText(e.target.value)} placeholder={missedRecord.workMode === "WFH" ? "Summarize your completed WFH tasks…" : "Summarize your WFO work journal for that day…"} className="text-xs" />
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="missed-reason" className="text-xs font-semibold">
              Reason <span className="text-red-500">*</span>
            </Label>
            <Textarea id="missed-reason" required disabled={isPending} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain why you forgot to check out…" className="text-xs" />
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-md px-3 py-2">
              {errorMsg}
            </p>
          )}

          <Button type="submit" disabled={isPending} className="w-full min-h-11 font-semibold cursor-pointer">
            {isPending ? <><LoadingSpinner size={16} className="mr-2" />Submitting…</> : (submitLabel || (autoCheckIn ? "Submit Correction & Check In" : "Submit Check-out Correction"))}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
