import { requireUser } from "@/lib/auth";
import { getAdminDashboardData, parseMonthKey } from "@/data/admin-dashboard";
import { AdminDashboardClient } from "./admin-dashboard-client";
import { ConfettiTrigger } from "@/components/confetti-trigger";
import { DailySignalsBanner } from "@/components/daily-signals-banner";
import {
  formatMonthLabel,
  getMonthRange,
  normalizeReportMonth,
  summarizeAttendanceStatuses,
} from "@/lib/attendance-report";
import { getJakartaDateKey, dateOnlyFromKey } from "@/lib/attendance-time";
import {
  dateOnly,
  formatDateKey,
  getCalendarDays,
} from "@/lib/calendar";

export const dynamic = "force-dynamic";
import { getHelpRules } from "@/lib/default-help-rules";
import { fetchPersonalWorkCalendarMonthAction } from "@/app/(dashboard)/member/calendar-actions";
import { ToastNotificationListener } from "@/components/toast-notification-listener";

const successMessages: Record<string, string> = {
  checkin: "Successfully checked in WFH!",
  checkout: "Successfully checked out WFH!",
  done: "Today's attendance has been completed.",
  "qr-created": "Personal QR card generated successfully.",
};

const errorMessages: Record<string, string> = {
  studio: "Placement studio not found.",
  mode: "Today's schedule is not configured for WFH.",
  "missing-checkout": "You have not checked out on the previous day. Please submit an attendance correction.",
};

import type { Prisma } from "@/generated/prisma/client";
import { PageHeader } from "@/components/shared/page-header";


export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; tab?: string }>;
}) {
  const currentUser = await requireUser();
  const params = await searchParams;

  const month = parseMonthKey(params.month);
  const [data, helpRules, initialCalendarData] = await Promise.all([
    getAdminDashboardData(currentUser.id, currentUser.defaultStudioId, params.month),
    getHelpRules(currentUser.defaultStudioId),
    fetchPersonalWorkCalendarMonthAction({ monthKey: month.monthKey }),
  ]);
  const currentDate = new Date();
  const birthDate = currentUser.birthDate ? new Date(currentUser.birthDate) : null;
  const isBirthday = birthDate &&
    birthDate.getUTCDate() === currentDate.getDate() &&
    birthDate.getUTCMonth() === currentDate.getMonth();

  const { leadingBlankDays, days } = getCalendarDays(
    data.selectedMonth.year,
    data.selectedMonth.monthIndex
  );

  // Convert schedules array to record/map for client lookups
  const scheduleByDateMap: Record<string, { workMode: string; note: string | null }> = {};
  for (const sched of data.personalSchedules) {
    scheduleByDateMap[formatDateKey(sched.workDate)] = {
      workMode: sched.workMode,
      note: sched.note,
    };
  }

  // Convert attendance array to record/map for client lookups
  const attendanceByDateMap: Record<string, { status: string; isManualCorrection: boolean; workMode: string }> = {};
  for (const rec of data.monthlyAttendance) {
    attendanceByDateMap[formatDateKey(rec.attendanceDate)] = {
      status: rec.status,
      isManualCorrection: rec.isManualCorrection,
      workMode: rec.workMode,
    };
  }

  const todayKey = formatDateKey(dateOnly());
  const defaultTab = params.tab === "studio" ? "studio" : "personal";

  return (
    <>
      <PageHeader
        badge="Welcome, Admin"
        title="Admin Dashboard"
        description={`Hello ${currentUser.name}. This page contains your personal attendance and studio operational modules.`}
      />
      <ToastNotificationListener successMessages={successMessages} errorMessages={errorMessages} />
      {isBirthday && (
        <>
          <ConfettiTrigger preset="fireworks" storageKey="user_birthday_confetti" />
          <div className="rounded-xl border border-pink-200 dark:border-pink-900 bg-pink-50 dark:bg-pink-950/20 p-5 text-sm text-pink-850 dark:text-pink-300 mb-6 flex items-center gap-4 shadow-sm">
            <span className="text-3xl">🎂</span>
            <div>
              <h3 className="font-bold text-base text-pink-900 dark:text-pink-400">Happy Birthday, {currentUser.name}! 🎉</h3>
              <p className="text-xs text-pink-700 dark:text-pink-400 mt-0.5">May your day be filled with joy and happiness. Thank you for your amazing contribution to the team!</p>
            </div>
          </div>
        </>
      )}

      <DailySignalsBanner signals={data.dailySignals} currentUserId={currentUser.id} userRole={currentUser.role} />

      <AdminDashboardClient
        currentUser={currentUser}
        defaultTab={defaultTab}
        data={data}
        days={days}
        leadingBlankDays={leadingBlankDays}
        todayKey={todayKey}
        scheduleByDateMap={scheduleByDateMap}
        attendanceByDateMap={attendanceByDateMap}
        rulesWfoContent={helpRules.rules_wfo}
        rulesPlanContent={helpRules.rules_wfh_plan}
        rulesReportContent={helpRules.rules_wfh_report}
        initialCalendarData={initialCalendarData}
      />
    </>
  );
}
