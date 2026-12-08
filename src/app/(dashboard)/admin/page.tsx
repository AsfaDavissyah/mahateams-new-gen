import { requireUser } from "@/lib/auth";
import { attendanceSuccessMessages, attendanceErrorMessages } from "@/lib/attendance-messages";
import { getAdminDashboardData, parseMonthKey } from "@/data/admin-dashboard";
import { AdminDashboardClient } from "./admin-dashboard-client";
import { ConfettiTrigger } from "@/components/confetti-trigger";
import { DailySignalsBanner } from "@/components/daily-signals-banner";

export const dynamic = "force-dynamic";
import { getHelpRules } from "@/lib/default-help-rules";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import { isBirthdayToday } from "@/lib/attendance-time";
import { ToastNotificationListener } from "@/components/toast-notification-listener";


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
    getPersonalWorkCalendarMonthData(
      currentUser.id,
      currentUser.defaultStudioId,
      month.monthKey
    ),
  ]);
  const isBirthday = isBirthdayToday(currentUser.birthDate);
  const defaultTab = params.tab === "studio" ? "studio" : "personal";

  return (
    <>
      <PageHeader
        badge="Welcome, Admin"
        title="Admin Dashboard"
        description={`Hello ${currentUser.name}. This page contains your personal attendance and studio operational modules.`}
      />
      <ToastNotificationListener successMessages={attendanceSuccessMessages} errorMessages={attendanceErrorMessages} />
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
        defaultStudioId={currentUser.defaultStudioId}
        defaultTab={defaultTab}
        data={{
          studio: data.studio,
          summary: data.summary,
          recentAttendance: data.recentAttendance,
          picketToday: data.picketToday,
          monthLabel: data.monthLabel,
          personalWorkDayBalance: data.personalWorkDayBalance,
          personalAnnualLeaveBalance: data.personalAnnualLeaveBalance,
          selectedMonth: {
            year: data.selectedMonth.year,
            monthIndex: data.selectedMonth.monthIndex,
            monthKey: data.selectedMonth.monthKey,
          },
          personalSummary: data.personalSummary,
          hasQrCredential: Boolean(data.qrCredential),
          todayRecord: data.todayRecord,
          todaySchedule: data.todaySchedule,
          attendancePolicy: data.attendancePolicy,
          dailyTrend: data.dailyTrend,
          pendingRequestList: data.pendingRequestList,
          pendingCorrectionList: data.pendingCorrectionList,
          activeAnnouncements: data.activeAnnouncements,
        }}
        rulesWfoContent={helpRules.rules_wfo}
        rulesPlanContent={helpRules.rules_wfh_plan}
        rulesReportContent={helpRules.rules_wfh_report}
        initialCalendarData={initialCalendarData}
      />
    </>
  );
}
