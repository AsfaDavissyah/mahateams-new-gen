import { CALENDAR_STATUS_TOKENS } from "@/lib/calendar/calendar-tokens";
import { formatDate as formatUtcDate } from "@/lib/calendar/dates";
import { ATTENDANCE_STATUS_LABEL } from "@/lib/signals/labels";

export type AttendanceRecordItem = {
  id: string;
  attendanceDate: Date | string;
  workMode: string;
  status: string;
  checkInAt: Date | string | null;
  checkOutAt: Date | string | null;
  lateMinutes: number;
  earlyCheckoutMinutes: number;
  mood?: string | null;
  moodNote?: string | null;
  wfhPlan?: string | null;
  wfhReport?: string | null;
  isManualCorrection?: boolean;
  extraWorkdayBalanceApplied?: boolean;
  locationValidationStatus?: string;
  distanceMeters?: number | null;
  ownerStudio: { id: string; name: string };
  locationStudio?: { id: string; name: string } | null;
  corrections?: Array<{
    id: string;
    status: string;
    newStatus: string | null;
    createdAt: Date | string;
  }>;
};

export type MonthlyStats = {
  total: number;
  onTime: number;
  late: number;
  wfh: number;
  alpha: number;
  leave: number;
  onTimeRate: number;
  totalLateMinutes: number;
  totalEarlyMinutes: number;
  workDayBalance: number;
};

export const statusLabel = ATTENDANCE_STATUS_LABEL;

export const statusBadgeStyle: Record<string, { badgeClass: string; dotClass: string }> = CALENDAR_STATUS_TOKENS;

export const mobileStatusMeta: Record<string, { label: string; pillClass: string }> = CALENDAR_STATUS_TOKENS;

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function formatDate(date: Date | string) {
  return formatUtcDate(date, true);
}

export function formatFullDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

export function formatTime(date: Date | string | null | undefined) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

export function getIsoDateKey(date: Date | string) {
  return typeof date === "string" ? date.slice(0, 10) : date.toISOString().slice(0, 10);
}

export function isCorrectionEligible(record: AttendanceRecordItem, maxCorrectionDays: number) {
  const diffDays = Math.floor((Date.now() - new Date(record.attendanceDate).getTime()) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= maxCorrectionDays;
}

export function filterRiwayatRecords(records: AttendanceRecordItem[], statusFilter: string, searchQuery: string) {
  const q = searchQuery.toLowerCase().trim();
  return records.filter((r) => {
    if (statusFilter !== "ALL") {
      if (statusFilter === "ON_TIME" && !(r.status === "ON_TIME" || r.status === "PRESENT")) return false;
      if (statusFilter === "LATE" && r.status !== "LATE") return false;
      if (statusFilter === "ALPHA" && r.status !== "ALPHA") return false;
      if (statusFilter === "WFH" && r.status !== "WFH" && r.workMode !== "WFH") return false;
      if (statusFilter === "LEAVE" && !(r.status === "SICK" || r.status === "PERMISSION" || r.status === "LEAVE" || r.status === "DISPENSATION")) return false;
    }
    if (!q) return true;
    return (
      formatDate(r.attendanceDate).toLowerCase().includes(q) ||
      r.workMode.toLowerCase().includes(q) ||
      (statusLabel[r.status] ?? r.status).toLowerCase().includes(q) ||
      r.ownerStudio.name.toLowerCase().includes(q) ||
      (r.locationStudio?.name ?? "").toLowerCase().includes(q)
    );
  });
}
