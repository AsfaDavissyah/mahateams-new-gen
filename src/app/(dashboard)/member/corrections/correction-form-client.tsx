"use client";

import { useState } from "react";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/calendar/dates";
import { addMinutesToClock, formatJakartaHHmm, isMissedCheckout } from "@/lib/attendance/missed-checkout";
import { CorrectionRecordPicker } from "./_components/correction-record-picker";
import {
  CORRECTION_HELPER_TEXT,
  CORRECTION_VARIANT_STYLE,
  minutesToTime,
  parseTimeToMinutes,
} from "./_components/correction-rules-helpers";
import { CorrectionRulesDialog } from "./_components/correction-rules-dialog";
import { CorrectionTimeFields } from "./_components/correction-time-fields";

type RecordItem = {
  id: string;
  attendanceDate: Date;
  status: string;
  workMode?: string;
  checkInAt?: Date | null;
  checkOutAt?: Date | null;
  wfhPlan?: string | null;
  wfhReport?: string | null;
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
  const isPreselectedMissedCheckout = Boolean(preselectedRecord && isMissedCheckout(preselectedRecord));
  const initialStatus = isPreselectedMissedCheckout
    ? preselectedRecord?.workMode === "WFH"
      ? "WFH"
      : preselectedRecord?.status === "LATE"
        ? "LATE"
        : "ON_TIME"
    : "ON_TIME";
  const [newStatus, setNewStatus] = useState(initialStatus);
  const [selectedRecordId, setSelectedRecordId] = useState(preselectedRecord?.id ?? "");

  const policyStartMinutes = parseTimeToMinutes(policyCheckInTime, 8 * 60);
  const policyEndMinutes = parseTimeToMinutes(policyCheckOutTime, 16 * 60);
  const scheduledDurationMinutes = Math.max(60, policyEndMinutes - policyStartMinutes);
  const scheduledDurationHours = (scheduledDurationMinutes / 60).toFixed(
    scheduledDurationMinutes % 60 === 0 ? 0 : 1,
  );

  const prefilledInTime =
    isPreselectedMissedCheckout && preselectedRecord?.checkInAt
      ? formatJakartaHHmm(preselectedRecord.checkInAt)
      : policyCheckInTime || "08:00";
  const prefilledOutTime =
    isPreselectedMissedCheckout && preselectedRecord?.checkInAt
      ? addMinutesToClock(prefilledInTime, scheduledDurationMinutes)
      : policyCheckOutTime || "16:00";

  const [proposedCheckInTime, setProposedCheckInTime] = useState(prefilledInTime);
  const [proposedCheckOutTime, setProposedCheckOutTime] = useState(prefilledOutTime);

  const isWfh = newStatus === "WFH";
  const isPhysical = newStatus === "ON_TIME" || newStatus === "LATE";
  const showTimeInput = isPhysical || isWfh;
  const selectedRecord = preselectedRecord ?? recentRecords.find((record) => record.id === selectedRecordId) ?? null;
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const selectedDateKey = selectedRecord ? new Date(selectedRecord.attendanceDate).toISOString().slice(0, 10) : "";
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

  const currentDurationMinutes =
    parseTimeToMinutes(proposedCheckOutTime, 16 * 60) - parseTimeToMinutes(proposedCheckInTime, 8 * 60);
  const isInsufficientDuration =
    isPhysical && (isPastRecord || Boolean(proposedCheckOutTime)) && currentDurationMinutes < scheduledDurationMinutes;

  return (
    <form action={action} method="POST" encType="multipart/form-data" className="grid gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="record-select" className="text-sm font-medium text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span>Select Attendance Record / Date</span>
            <span className="text-red-500">*</span>
          </div>
          <CorrectionRulesDialog rulesContent={rulesContent} maxCorrectionDays={maxCorrectionDays} />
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
            <Link href="/member/corrections" className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1 self-start">
              Cancel selection &amp; search another date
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
          {memberStatus !== "INTERN" && <option value="WFH">Work From Home (WFH)</option>}
          <option value="PERMISSION">Personal Leave</option>
          <option value="SICK">Sick Leave</option>
          <option value="DISPENSATION">Official Dispensation</option>
          {memberStatus === "TEAM" && <option value="LEAVE">Annual Leave</option>}
        </select>
      </div>

      {helper && (
        <div className={`flex gap-2 rounded-lg border p-3 text-xs leading-relaxed animate-in fade-in duration-200 ${CORRECTION_VARIANT_STYLE[helper.variant]}`}>
          <div>
            <span className="font-bold">{helper.title}:</span> {helper.desc}
          </div>
        </div>
      )}

      <CorrectionTimeFields
        isWfh={isWfh}
        showTimeInput={showTimeInput}
        isPastRecord={isPastRecord}
        proposedCheckInTime={proposedCheckInTime}
        proposedCheckOutTime={proposedCheckOutTime}
        policyCheckInTime={policyCheckInTime}
        policyCheckOutTime={policyCheckOutTime}
        scheduledDurationHours={scheduledDurationHours}
        currentDurationMinutes={currentDurationMinutes}
        isInsufficientDuration={isInsufficientDuration}
        onCheckInChange={handleCheckInChange}
        onCheckOutChange={setProposedCheckOutTime}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="attachment" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Supporting Document / Attachment{" "}
          <span className="text-xs font-normal text-zinc-500">
            ({newStatus === "DISPENSATION" || newStatus === "SICK" ? "required" : "optional"}, max 2MB)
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

      <SubmitButton icon={<PlusCircle className="size-4" />} loadingText="Submitting..." className="w-full mt-2">
        Submit Correction
      </SubmitButton>
    </form>
  );
}
