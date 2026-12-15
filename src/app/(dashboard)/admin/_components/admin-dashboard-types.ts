import type { AttendanceSummary } from "@/lib/attendance/attendance-report";
import type { PersonalCalendarMonthData } from "@/lib/calendar/calendar";
import type { MissedCheckoutPromptData } from "@/lib/attendance/missed-checkout";
import { ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_STYLE } from "@/lib/signals/labels";

export type AdminDashboardData = {
  studio: { name: string; address: string | null } | null;
  summary: AttendanceSummary;
  recentAttendance: Array<{
    id: string;
    workMode: string;
    status: string;
    checkInAt: Date | null;
    checkOutAt: Date | null;
    user: { name: string; email: string };
    locationStudio: { name: string } | null;
  }>;
  picketToday: Array<{
    id: string;
    user: { name: string };
    studio?: { name: string } | null;
    note?: string | null;
  }>;
  monthLabel: string;
  personalWorkDayBalance: number;
  personalAnnualLeaveBalance?: number;
  selectedMonth: { year: number; monthIndex: number; monthKey?: string };
  personalSummary: AttendanceSummary;
  hasQrCredential: boolean;
  todayRecord: {
    checkInAt: Date | null;
    checkOutAt: Date | null;
    status: string;
    workMode: string;
    wfhPlan?: string | null;
    wfhReport?: string | null;
  } | null;
  todaySchedule?: { workMode: string } | null;
  attendancePolicy?: { checkInTime: string; checkOutTime: string } | null;
  unresolvedMissedCheckout?: MissedCheckoutPromptData | null;
  dailyTrend?: Array<{ date?: string; dateLabel: string; onTime?: number; late?: number; count: number }>;
  pendingRequestList?: Array<{
    id: string;
    userId: string;
    type: string;
    startDate: Date;
    endDate: Date;
    reason: string;
    user: { name: string; email: string };
  }>;
  pendingCorrectionList?: Array<{
    id: string;
    attendanceRecordId: string;
    newStatus: string | null;
    reason: string;
    requestedBy: { name: string; email: string };
  }>;
  activeAnnouncements: Array<{
    id: string;
    title: string;
    message: string;
    publishAt: Date | string;
    eventDate: Date | string | null;
    priority: number;
  }>;
};

export type AdminDashboardProps = {
  defaultStudioId: string | null;
  defaultTab?: "personal" | "studio";
  data: AdminDashboardData;
  rulesWfoContent?: string;
  rulesPlanContent?: string;
  rulesReportContent?: string;
  initialCalendarData: PersonalCalendarMonthData;
};

export const statusLabel = ATTENDANCE_STATUS_LABEL;
export const statusColor = ATTENDANCE_STATUS_STYLE;

export function formatTime(date: Date | null | string) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

export function formatFullDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
