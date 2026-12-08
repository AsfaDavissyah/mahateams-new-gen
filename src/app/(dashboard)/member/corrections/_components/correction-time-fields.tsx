"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  isWfh: boolean;
  showTimeInput: boolean;
  isPastRecord: boolean;
  proposedCheckInTime: string;
  proposedCheckOutTime: string;
  policyCheckInTime: string;
  policyCheckOutTime: string;
  scheduledDurationHours: string;
  currentDurationMinutes: number;
  isInsufficientDuration: boolean;
  onCheckInChange: (value: string) => void;
  onCheckOutChange: (value: string) => void;
};

/** Conditional check-in/out time inputs and WFH work plan/report fields. */
export function CorrectionTimeFields({
  isWfh,
  showTimeInput,
  isPastRecord,
  proposedCheckInTime,
  proposedCheckOutTime,
  policyCheckInTime,
  policyCheckOutTime,
  scheduledDurationHours,
  currentDurationMinutes,
  isInsufficientDuration,
  onCheckInChange,
  onCheckOutChange,
}: Props) {
  return (
    <>
      {showTimeInput && (
        <div className="grid gap-3 animate-in fade-in slide-in-from-top-1 duration-150 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="proposed-check-in-time" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Proposed Check-In Time (WIB) <span className="text-red-500">*</span>
            </label>
            <Input
              id="proposed-check-in-time"
              name="proposedCheckInTime"
              type="time"
              required={showTimeInput}
              value={proposedCheckInTime}
              onChange={(e) => onCheckInChange(e.target.value)}
              className="w-full h-9 bg-white dark:bg-zinc-950"
            />
            <p className="text-[10px] text-zinc-500">
              {isWfh ? "Enter WFH work start time." : "Enter estimated arrival time at the studio."}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="proposed-check-out-time" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Proposed Check-Out Time (WIB){" "}
              {isWfh || isPastRecord ? <span className="text-red-500">*</span> : <span className="text-zinc-400">(optional)</span>}
            </label>
            <Input
              id="proposed-check-out-time"
              name="proposedCheckOutTime"
              type="time"
              required={isWfh || isPastRecord}
              value={proposedCheckOutTime}
              onChange={(e) => onCheckOutChange(e.target.value)}
              className="w-full h-9 bg-white dark:bg-zinc-950"
            />
            <p className="text-[10px] text-zinc-500">
              {isWfh
                ? "Enter WFH work end time."
                : isPastRecord
                  ? `Fulfills ${scheduledDurationHours}h scheduled duration (${policyCheckInTime} - ${policyCheckOutTime}).`
                  : "Can be left blank for today if not checked out yet."}
            </p>
            {isInsufficientDuration && (
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                ⚠️ Working duration is {(currentDurationMinutes / 60).toFixed(1)}h. Scheduled duration requires at least {scheduledDurationHours}h.
              </p>
            )}
          </div>
        </div>
      )}

      {isWfh && (
        <div className="grid gap-3 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wfh-plan" className="text-sm font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span>WFH Work Plan</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <Textarea
              id="wfh-plan"
              name="wfhPlan"
              placeholder="Write down the tasks and targets you planned to work on for this day..."
              required={isWfh}
              rows={3}
              className="bg-white dark:bg-zinc-950"
            />
            <p className="text-[10px] text-zinc-500">Details of tasks scheduled for WFH.</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="wfh-report" className="text-sm font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span>WFH Work Report</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <Textarea
              id="wfh-report"
              name="wfhReport"
              placeholder="Write down the completed tasks, deliverables, and progress achieved on this day..."
              required={isWfh}
              rows={3}
              className="bg-white dark:bg-zinc-950"
            />
            <p className="text-[10px] text-zinc-500">Summary of completed work and outcomes during WFH.</p>
          </div>
        </div>
      )}
    </>
  );
}
