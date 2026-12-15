import { getJakartaDateKey } from "@/lib/attendance/attendance-time";

export const MISSED_CHECKOUT_LABEL = "Missed Check-out";
export const MISSED_CHECKOUT_HINT = "Did not check out";

const WORK_CHECKIN_STATUSES = new Set(["PRESENT", "ON_TIME", "LATE", "WFH"]);

export type MissedCheckoutCandidate = {
  attendanceDate: Date | string;
  status?: string | null;
  checkInAt?: Date | string | null;
  checkOutAt?: Date | string | null;
};

/** Normalizes a stored Date or ISO date string into YYYY-MM-DD key. */
export function toAttendanceDateKey(value: Date | string): string {
  return typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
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
