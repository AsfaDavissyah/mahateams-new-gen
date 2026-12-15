import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  HeartPulse,
  Home,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import type { MetricType } from "../page";
import { isMissedCheckout, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";

export type DetailAttendanceRecord = {
  id: string;
  attendanceDate: string;
  workMode: string;
  status: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  lateMinutes: number | null;
  earlyCheckoutMinutes: number | null;
  locationValidationStatus: string;
  distanceMeters: number | null;
  isManualCorrection: boolean;
  mood: string | null;
  moodNote: string | null;
  createdAt: string;
  updatedAt: string;
  wfhPlan: string | null;
  wfhReport: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    memberStatus: string;
    defaultStudio: { name: string } | null;
  };
  ownerStudio: { name: string } | null;
  locationStudio: { name: string } | null;
};

export type MinusWorkdayUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  memberStatus: string;
  workDayBalance: number;
  internStartDate: string | null;
  internEndDate: string | null;
  defaultStudio: { name: string } | null;
  placementStudio: { name: string } | null;
  lastAttendance: {
    attendanceDate: string;
    status: string;
  } | null;
};

export type DetailSummary = {
  total: number;
  sick: number;
  dispensation: number;
  late: number;
  onTime: number;
  alpha: number;
  wfh: number;
  permission: number;
  leave: number;
  minusWorkdays: number;
};

export type DetailStatisticProps = {
  currentUser: {
    id: string;
    name: string;
    role: string;
    defaultStudioId: string | null;
    defaultStudioName: string | null;
  };
  metric: MetricType;
  rangeFrom: string;
  rangeTo: string;
  selectedStudio: string;
  memberStatus: "ALL" | "TEAM" | "INTERN";
  searchQuery: string;
  studios: Array<{ id: string; name: string }>;
  summary: DetailSummary;
  attendanceRecords: DetailAttendanceRecord[];
  minusWorkdayUsers: MinusWorkdayUser[];
};

export const METRIC_CONFIG: Record<
  MetricType,
  { label: string; icon: LucideIcon; color: string; bgActive: string }
> = {
  TOTAL: {
    label: "Total Attendance",
    icon: ClipboardCheck,
    color: "text-blue-600 dark:text-blue-400",
    bgActive: "border-blue-500 bg-blue-50/60 dark:bg-blue-950/40",
  },
  SICK: {
    label: "Sick",
    icon: HeartPulse,
    color: "text-violet-600 dark:text-violet-400",
    bgActive: "border-violet-500 bg-violet-50/60 dark:bg-violet-950/40",
  },
  LATE: {
    label: "Late",
    icon: Clock3,
    color: "text-orange-600 dark:text-orange-400",
    bgActive: "border-orange-500 bg-orange-50/60 dark:bg-orange-950/40",
  },
  ON_TIME: {
    label: "On Time",
    icon: CheckCircle2,
    color: "text-emerald-600 dark:text-emerald-400",
    bgActive: "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40",
  },
  ALPHA: {
    label: "Alpha",
    icon: AlertTriangle,
    color: "text-red-600 dark:text-red-400",
    bgActive: "border-red-500 bg-red-50/60 dark:bg-red-950/40",
  },
  WFH: {
    label: "WFH",
    icon: Home,
    color: "text-sky-600 dark:text-sky-400",
    bgActive: "border-sky-500 bg-sky-50/60 dark:bg-sky-950/40",
  },
  LEAVE: {
    label: "Leave / Permission",
    icon: Calendar,
    color: "text-amber-600 dark:text-amber-400",
    bgActive: "border-amber-500 bg-amber-50/60 dark:bg-amber-950/40",
  },
  MINUS_WORKDAYS: {
    label: "Workday Debt",
    icon: ShieldAlert,
    color: "text-rose-600 dark:text-rose-400",
    bgActive: "border-rose-500 bg-rose-50/60 dark:bg-rose-950/40",
  },
};

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csvContent =
    "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/** Triggers a CSV download for either workday-debt users or attendance records. */
export function exportDetailCsv(params: {
  metric: MetricType;
  studioLabel: string;
  rangeFrom: string;
  rangeTo: string;
  minusWorkdayUsers: MinusWorkdayUser[];
  attendanceRecords: DetailAttendanceRecord[];
}) {
  const { metric, studioLabel, rangeFrom, rangeTo, minusWorkdayUsers, attendanceRecords } = params;

  if (metric === "MINUS_WORKDAYS") {
    const headers = [
      "Name",
      "Email",
      "Role",
      "Member Status",
      "Default Studio",
      "Workday Debt (Days)",
      "Intern Start",
      "Intern End",
    ];
    const rows = minusWorkdayUsers.map((u) => [
      `"${u.name}"`,
      `"${u.email}"`,
      u.role,
      u.memberStatus,
      `"${u.defaultStudio?.name || "-"}"`,
      Math.abs(u.workDayBalance),
      u.internStartDate ? u.internStartDate.slice(0, 10) : "-",
      u.internEndDate ? u.internEndDate.slice(0, 10) : "-",
    ]);
    downloadCsv(`Hutang_Hari_Kerja_${studioLabel}_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    return;
  }

  const headers = [
    "Date",
    "Name",
    "Email",
    "Member Status",
    "Work Mode",
    "Status",
    "Check-In",
    "Check-Out",
    "Late (Minutes)",
    "Plan / Notes",
    "Studio",
  ];
  const rows = attendanceRecords.map((r) => [
    r.attendanceDate.slice(0, 10),
    `"${r.user.name}"`,
    `"${r.user.email}"`,
    r.user.memberStatus,
    r.workMode,
    r.status,
    r.checkInAt ? new Date(r.checkInAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "-",
    isMissedCheckout(r)
      ? MISSED_CHECKOUT_LABEL
      : r.checkOutAt
        ? new Date(r.checkOutAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        : "-",
    r.lateMinutes ?? 0,
    `"${(r.wfhPlan || r.moodNote || "").replace(/"/g, '""')}"`,
    `"${r.ownerStudio?.name || "-"}"`,
  ]);
  downloadCsv(`Presensi_${metric}_${rangeFrom}_${rangeTo}_${studioLabel}.csv`, headers, rows);
}
