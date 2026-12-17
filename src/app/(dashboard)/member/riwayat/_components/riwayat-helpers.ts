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

export const statusBadgeStyle: Record<string, { badgeClass: string; dotClass: string }> = {
  ON_TIME: { badgeClass: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/40", dotClass: "bg-emerald-500" },
  PRESENT: { badgeClass: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/40", dotClass: "bg-emerald-500" },
  LATE: { badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/40", dotClass: "bg-amber-500" },
  WFH: { badgeClass: "bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900/40", dotClass: "bg-blue-500" },
  ALPHA: { badgeClass: "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900/40", dotClass: "bg-rose-500" },
  SICK: { badgeClass: "bg-violet-50 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300 border-violet-200 dark:border-violet-900/40", dotClass: "bg-violet-500" },
  PERMISSION: { badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/40", dotClass: "bg-amber-500" },
  DISPENSATION: { badgeClass: "bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300 border-teal-200 dark:border-teal-900/40", dotClass: "bg-teal-500" },
  LEAVE: { badgeClass: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-900/40", dotClass: "bg-sky-500" },
  HOLIDAY: { badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700", dotClass: "bg-zinc-400" },
  OFF_DAY: { badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700", dotClass: "bg-zinc-400" },
};

export const mobileStatusMeta: Record<string, { label: string; pillClass: string }> = {
  ON_TIME: { label: "On Time", pillClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" },
  PRESENT: { label: "On Time", pillClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" },
  LATE: { label: "Late", pillClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300" },
  WFH: { label: "WFH", pillClass: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" },
  ALPHA: { label: "Alpha", pillClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" },
  SICK: { label: "Sick", pillClass: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300" },
  PERMISSION: { label: "Permit", pillClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300" },
  DISPENSATION: { label: "Disp.", pillClass: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300" },
  LEAVE: { label: "Leave", pillClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300" },
  HOLIDAY: { label: "Holiday", pillClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
  OFF_DAY: { label: "Off", pillClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300" },
};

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
