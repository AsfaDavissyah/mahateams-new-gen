"use client";

import { useState } from "react";
import { PlusCircle, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CorrectionRecordPicker } from "./correction-record-picker";

type RecordItem = {
  id: string;
  attendanceDate: Date;
  status: string;
};

type Props = {
  recentRecords: RecordItem[];
  preselectedRecord: RecordItem | null;
  statusLabel: Record<string, string>;
  statusColor: Record<string, string>;
  memberStatus?: string;
  action: (formData: FormData) => void;
  rulesContent?: string;
  maxCorrectionDays?: number;
  policyCheckInTime?: string;
  policyCheckOutTime?: string;
};

function parseTimeToMinutes(timeStr: string, fallback: number): number {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return fallback;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

const CORRECTION_HELPER_TEXT: Record<string, { title: string; desc: string; variant: "amber" | "violet" | "emerald" | "blue" | "rose" }> = {
  SICK: {
    title: "Sick Leave",
    desc: "A supporting document is required. An approved sick correction does not create workday debt.",
    variant: "violet",
  },
  PERMISSION: {
    title: "Personal Leave",
    desc: "This correction still requires a replacement workday.",
    variant: "amber",
  },
  DISPENSATION: {
    title: "Official Dispensation",
    desc: "Requires an official support document and does not affect workday balance.",
    variant: "emerald",
  },
  LEAVE: {
    title: "Annual Leave",
    desc: "Uses annual leave balance and does not create workday debt.",
    variant: "rose",
  },
  ON_TIME: {
    title: "On Time",
    desc: "Corrects your attendance to present on time. Working hours match scheduled work duration.",
    variant: "blue",
  },
  LATE: {
    title: "Late",
    desc: "Corrects your attendance to late. Check-out time automatically adjusts to fulfill scheduled work duration.",
    variant: "amber",
  },
  WFH: {
    title: "Work From Home",
    desc: "Corrects your attendance to WFH. Requires WFH Work Plan, WFH Work Report, and working hours.",
    variant: "blue",
  },
};

export function CorrectionFormClient({
  recentRecords,
  preselectedRecord,
  statusLabel,
  statusColor,
  memberStatus,
  action,
  rulesContent,
  maxCorrectionDays = 14,
  policyCheckInTime = "08:00",
  policyCheckOutTime = "16:00",
}: Props) {
  const [newStatus, setNewStatus] = useState("ON_TIME");
  const [selectedRecordId, setSelectedRecordId] = useState(preselectedRecord?.id ?? "");

  const policyStartMinutes = parseTimeToMinutes(policyCheckInTime, 8 * 60);
  const policyEndMinutes = parseTimeToMinutes(policyCheckOutTime, 16 * 60);
  const scheduledDurationMinutes = Math.max(60, policyEndMinutes - policyStartMinutes);
  const scheduledDurationHours = (scheduledDurationMinutes / 60).toFixed(
    scheduledDurationMinutes % 60 === 0 ? 0 : 1
  );

  const [proposedCheckInTime, setProposedCheckInTime] = useState(policyCheckInTime || "08:00");
  const [proposedCheckOutTime, setProposedCheckOutTime] = useState(policyCheckOutTime || "16:00");

  function formatDate(date: Date) {
    return new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(date));
  }

  const isWfh = newStatus === "WFH";
  const isPhysical = newStatus === "ON_TIME" || newStatus === "LATE";
  const showTimeInput = isPhysical || isWfh;
  const selectedRecord = preselectedRecord ?? recentRecords.find((record) => record.id === selectedRecordId) ?? null;
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const selectedDateKey = selectedRecord
    ? new Date(selectedRecord.attendanceDate).toISOString().slice(0, 10)
    : "";
  const isPastRecord = Boolean(selectedDateKey && selectedDateKey < todayKey);
  const helper = CORRECTION_HELPER_TEXT[newStatus];

  const handleStatusChange = (status: string) => {
    setNewStatus(status);
    if (status === "ON_TIME" || status === "LATE") {
      const inMinutes = parseTimeToMinutes(proposedCheckInTime, 8 * 60);
      setProposedCheckOutTime(minutesToTime(inMinutes + scheduledDurationMinutes));
    } else if (status === "WFH") {
      setProposedCheckOutTime(policyCheckOutTime || "16:00");
    }
  };

  const handleCheckInChange = (newInTime: string) => {
    setProposedCheckInTime(newInTime);
    if (isPhysical) {
      const inMinutes = parseTimeToMinutes(newInTime, 8 * 60);
      setProposedCheckOutTime(minutesToTime(inMinutes + scheduledDurationMinutes));
    }
  };

  const currentInMinutes = parseTimeToMinutes(proposedCheckInTime, 8 * 60);
  const currentOutMinutes = parseTimeToMinutes(proposedCheckOutTime, 16 * 60);
  const currentDurationMinutes = currentOutMinutes - currentInMinutes;
  const isInsufficientDuration =
    isPhysical &&
    (isPastRecord || Boolean(proposedCheckOutTime)) &&
    currentDurationMinutes < scheduledDurationMinutes;

  return (
    <form action={action} method="POST" encType="multipart/form-data" className="grid gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="record-select" className="text-sm font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span>Select Attendance Record / Date</span>
            <span className="text-red-500">*</span>
          </div>
          <Dialog>
            <DialogTrigger
              render={
                <button
                  type="button"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer shrink-0 shadow-none ml-auto"
                >
                  <span>Rules & Info</span>
                  <ChevronRight className="size-3.5 text-zinc-500" />
                </button>
              }
            />
            <DialogContent className="sm:max-w-md border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
              <DialogHeader>
                <DialogTitle>Attendance Correction Rules</DialogTitle>
                <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-450">
                  Regulations for submitting past attendance corrections:
                </DialogDescription>
              </DialogHeader>
              {rulesContent ? (
                <div
                  className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400"
                  dangerouslySetInnerHTML={{ __html: rulesContent }}
                />
              ) : (
                <div className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  <div>
                    <h4 className="font-bold text-zinc-900 dark:text-zinc-200">1. Correction Date Range</h4>
                    <p className="mt-0.5">Attendance corrections are allowed for dates ranging from <b>Today (H-0) up to {maxCorrectionDays} days ago</b>. Dates outside the {maxCorrectionDays}-day range cannot be selected.</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-zinc-900 dark:text-zinc-200">2. Estimated Check-in/out Time</h4>
                    <p className="mt-0.5">If correcting your status to physical presence (On Time or Late) or WFH, you must provide the proposed check-in and check-out times so the system can calculate attendance accurately.</p>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </label>
        {preselectedRecord ? (
          <>
            <input type="hidden" name="recordId" value={preselectedRecord.id} />
            <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 px-3 py-2 text-sm font-medium flex justify-between items-center">
              <span className="text-zinc-800 dark:text-zinc-200">{formatDate(preselectedRecord.attendanceDate)}</span>
              <Badge variant="secondary" className={statusColor[preselectedRecord.status]}>
                {statusLabel[preselectedRecord.status] ?? preselectedRecord.status}
              </Badge>
            </div>
            <Link
              href="/member/corrections"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1 self-start"
            >
              Cancel selection & search another date
            </Link>
          </>
        ) : (
          <CorrectionRecordPicker
            recentRecords={recentRecords}
            selectedRecordId={selectedRecordId}
            onSelectRecord={setSelectedRecordId}
            statusLabel={statusLabel}
            statusColor={statusColor}
            maxCorrectionDays={maxCorrectionDays}
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-status" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Proposed New Status <span className="text-red-500">*</span>
        </label>
        <select
          id="new-status"
          name="newStatus"
          value={newStatus}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-3 text-sm outline-none focus:border-zinc-950 dark:focus:border-zinc-300 focus:ring-1 focus:ring-zinc-950 dark:focus:ring-zinc-300"
          required
        >
          <option value="ON_TIME">On Time</option>
          <option value="LATE">Late</option>
          {memberStatus !== "INTERN" && (
            <option value="WFH">Work From Home (WFH)</option>
          )}
          <option value="PERMISSION">Personal Leave</option>
          <option value="SICK">Sick Leave</option>
          <option value="DISPENSATION">Official Dispensation</option>
          {memberStatus === "TEAM" && <option value="LEAVE">Annual Leave</option>}
        </select>
      </div>

      {helper && (
        <div
          className={`flex gap-2 rounded-lg border p-3 text-xs leading-relaxed animate-in fade-in duration-200 ${
            helper.variant === "amber"
              ? "border-amber-200 bg-amber-50/50 text-amber-800 dark:border-amber-900/30 dark:bg-amber-950/10 dark:text-amber-300"
              : helper.variant === "violet"
              ? "border-violet-200 bg-violet-50/50 text-violet-800 dark:border-violet-900/30 dark:bg-violet-950/10 dark:text-violet-300"
              : helper.variant === "emerald"
              ? "border-emerald-200 bg-emerald-50/50 text-emerald-800 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-emerald-300"
              : helper.variant === "rose"
              ? "border-red-200 bg-red-50/50 text-red-800 dark:border-red-900/30 dark:bg-red-950/10 dark:text-red-300"
              : "border-blue-200 bg-blue-50/50 text-blue-800 dark:border-blue-900/30 dark:bg-blue-950/10 dark:text-blue-300"
          }`}
        >
          <div>
            <span className="font-bold">{helper.title}:</span> {helper.desc}
          </div>
        </div>
      )}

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
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="w-full h-9 bg-white dark:bg-zinc-950"
            />
            <p className="text-[10px] text-zinc-500">
              {isWfh ? "Enter WFH work start time." : "Enter estimated arrival time at the studio."}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="proposed-check-out-time" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Proposed Check-Out Time (WIB) {isWfh || isPastRecord ? <span className="text-red-500">*</span> : <span className="text-zinc-400">(optional)</span>}
            </label>
            <Input
              id="proposed-check-out-time"
              name="proposedCheckOutTime"
              type="time"
              required={isWfh || isPastRecord}
              value={proposedCheckOutTime}
              onChange={(e) => setProposedCheckOutTime(e.target.value)}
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

      <div className="flex flex-col gap-1.5">
        <label htmlFor="attachment" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Supporting Document / Attachment{" "}
          <span className="text-xs font-normal text-zinc-500">
            ({(newStatus === "DISPENSATION" || newStatus === "SICK") ? "required" : "optional"}, max 2MB)
          </span>
        </label>
        <Input
          id="attachment"
          name="attachment"
          type="file"
          accept="image/*,application/pdf"
          required={newStatus === "DISPENSATION" || newStatus === "SICK"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && file.size > 2 * 1024 * 1024) {
              alert("The file exceeds the 2 MB limit. Please choose a smaller file.");
              e.target.value = "";
            }
          }}
          className="cursor-pointer file:mr-4 file:rounded-md file:border-0 file:bg-zinc-900 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-zinc-800"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="reason" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Reason for Correction <span className="text-red-500">*</span>
        </label>
        <Textarea
          id="reason"
          name="reason"
          placeholder="Example: Forgot to scan the QR check-in in the morning due to rush, but I arrived on time..."
          required
          rows={4}
          className="bg-white dark:bg-zinc-950"
        />
      </div>

      <Button type="submit" className="w-full mt-2">
        <PlusCircle className="size-4 mr-2" />
        Submit Correction
      </Button>
    </form>
  );
}
