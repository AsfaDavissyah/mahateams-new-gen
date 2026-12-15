import { formatDate as formatUtcDate } from "@/lib/calendar/dates";

export type DetailRecord = {
  id: string;
  attendanceDate: string;
  workMode: string;
  status: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  lateMinutes: number;
  earlyCheckoutMinutes?: number;
  locationValidationStatus?: string;
  distanceMeters?: number | null;
  checkInLatitude?: number | null;
  checkInLongitude?: number | null;
  checkOutLatitude?: number | null;
  checkOutLongitude?: number | null;
  isManualCorrection?: boolean;
  mood?: string | null;
  moodNote?: string | null;
  createdAt?: string;
  updatedAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    memberStatus?: string;
    currentMood?: string | null;
    defaultStudio?: { name: string } | null;
    workDayBalance?: number;
    annualLeaveBalance?: number;
    notes?: string | null;
    internProfile?: {
      program: string;
      institution: string;
      startDate: string;
      endDate: string;
      mentorName?: string | null;
    } | null;
  };
  createdBy?: { name: string } | null;
  ownerStudio: { name: string };
  locationStudio?: { name: string } | null;
  wfhPlan?: string | null;
  wfhReport?: string | null;
  statsRecap?: {
    total: number;
    onTime: number;
    late: number;
    sick: number;
    permission: number;
    alpha: number;
    wfh: number;
  };
  recentHistory?: Array<{
    id: string;
    attendanceDate: string;
    workMode: string;
    status: string;
    checkInAt: string | null;
    checkOutAt: string | null;
    lateMinutes?: number;
  }>;
};

export function formatDetailDate(dateVal: string | Date) {
  return formatUtcDate(dateVal, true);
}

export function formatDetailTime(dateVal: string | Date | null | undefined) {
  if (!dateVal) return "-";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(dateVal));
}

export function formatDetailTimestamp(dateVal?: string | Date | null) {
  if (!dateVal) return "-";
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(dateVal));
}

export function formatLocationValidation(status: string) {
  if (status === "INSIDE_RADIUS") return "Inside Studio Radius";
  if (status === "OUTSIDE_RADIUS") return "Outside Studio Radius";
  if (status === "NOT_REQUIRED") return "Location Not Required";
  return "Unavailable / Pending";
}

export function getDetailDateString(dateVal: unknown): string {
  if (!dateVal) return "";
  if (typeof dateVal === "string") return dateVal;
  if (dateVal instanceof Date) return dateVal.toISOString();
  return String(dateVal);
}

export function computeDetailStats(historyRecords: NonNullable<DetailRecord["recentHistory"]>) {
  return {
    total: historyRecords.length,
    onTime: historyRecords.filter((r) => r.checkInAt !== null && (!r.lateMinutes || r.lateMinutes === 0)).length,
    late: historyRecords.filter((r) => r.lateMinutes !== undefined && r.lateMinutes > 0).length,
    sick: historyRecords.filter((r) => r.status === "SICK").length,
    permission: historyRecords.filter((r) => r.status === "PERMISSION" || r.status === "DISPENSATION" || r.status === "LEAVE").length,
    alpha: historyRecords.filter((r) => r.status === "ALPHA").length,
    wfh: historyRecords.filter((r) => r.workMode === "WFH").length,
  };
}
