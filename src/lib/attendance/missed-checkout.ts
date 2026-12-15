import { getJakartaDateKey, timeToMinutes } from "@/lib/attendance/attendance-time";

export const MISSED_CHECKOUT_LABEL = "Missed Check-out";
export const MISSED_CHECKOUT_HINT = "Did not check out";

const WORK_CHECKIN_STATUSES = new Set(["PRESENT", "ON_TIME", "LATE", "WFH"]);

export type MissedCheckoutCandidate = {
  attendanceDate: Date | string;
  status?: string | null;
  checkInAt?: Date | string | null;
  checkOutAt?: Date | string | null;
};

export type MissedCheckoutPromptData = {
  recordId: string;
  dateKey: string;
  dateLabel: string;
  workMode: "WFO" | "WFH";
  status: string;
  checkInTime: string;
  defaultCheckOutTime: string;
  scheduledDurationMinutes: number;
  wfhPlan: string | null;
  existingReport: string | null;
  needsReport: boolean;
};

/** Normalizes a stored Date or ISO date string into YYYY-MM-DD key. */
export function toAttendanceDateKey(value: Date | string): string {
  return typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}

/** Formats a Date/ISO timestamp as HH:mm in Asia/Jakarta. */
export function formatJakartaHHmm(value: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date(value));
  const hour = parts.find((p) => p.type === "hour")?.value ?? "08";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour === "24" ? "00" : hour}:${minute}`;
}

/** Computes scheduled workday duration in minutes (minimum 60m). */
export function computeScheduledDurationMinutes(
  policy?: { checkInTime?: string | null; checkOutTime?: string | null } | null,
): number {
  const start = timeToMinutes(policy?.checkInTime, "08:00");
  const end = timeToMinutes(policy?.checkOutTime, "16:00");
  return Math.max(60, end - start);
}

/** Adds minutes to an HH:mm string, clamped to 23:59 on the same day. */
export function addMinutesToClock(clockHHmm: string, deltaMinutes: number): string {
  const base = timeToMinutes(clockHHmm, "08:00");
  const clamped = Math.min(23 * 60 + 59, Math.max(0, base + deltaMinutes));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** Builds serializable prompt payload for the blocking missed check-out dialog. */
export function serializeMissedCheckoutPrompt(
  record: {
    id: string;
    attendanceDate: Date | string;
    status: string;
    workMode: string;
    checkInAt: Date | string | null;
    wfhPlan?: string | null;
    wfhReport?: string | null;
  } | null,
  policy?: { checkInTime?: string | null; checkOutTime?: string | null } | null,
): MissedCheckoutPromptData | null {
  if (!record || !record.checkInAt) return null;
  const dateKey = toAttendanceDateKey(record.attendanceDate);
  const checkInTime = formatJakartaHHmm(record.checkInAt);
  const scheduledDurationMinutes = computeScheduledDurationMinutes(policy);
  const defaultCheckOutTime = addMinutesToClock(checkInTime, scheduledDurationMinutes);
  const trimmedReport = record.wfhReport?.trim() ?? "";

  return {
    recordId: record.id,
    dateKey,
    dateLabel: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${dateKey}T00:00:00.000Z`)),
    workMode: record.workMode === "WFH" ? "WFH" : "WFO",
    status: record.status,
    checkInTime,
    defaultCheckOutTime,
    scheduledDurationMinutes,
    wfhPlan: record.wfhPlan?.trim() || null,
    existingReport: trimmedReport || null,
    needsReport: trimmedReport.length === 0,
  };
}

/**
 * Returns true when an attendance record from a past day has a check-in timestamp
 * but no check-out timestamp (member forgot to check out).
 */
export function isMissedCheckout(
  record: MissedCheckoutCandidate,
  todayDateKey = getJakartaDateKey(),
): boolean {
  if (!record.checkInAt || record.checkOutAt) return false;
  if (record.status && !WORK_CHECKIN_STATUSES.has(record.status)) return false;
  return toAttendanceDateKey(record.attendanceDate) < todayDateKey;
}
