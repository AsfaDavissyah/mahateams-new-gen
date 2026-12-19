import { DailySignalsBanner } from "@/components/widgets/daily-signals-banner";
import { getAdminDashboardData, parseMonthKey } from "@/data/admin-dashboard";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import { getHelpRules } from "@/lib/signals/default-help-rules";
import { AdminDashboardClient } from "../admin-dashboard-client";

type Props = {
  userId: string;
  userRole: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  defaultStudioId: string | null;
  tabParam?: string;
};

/** Async Admin dashboard data container streamed inside Suspense. */
export async function AdminDashboardContent({
  userId,
  userRole,
  defaultStudioId,
  tabParam,
}: Props) {
  const month = parseMonthKey(undefined);
  const [data, helpRules, initialCalendarData] = await Promise.all([
    getAdminDashboardData(userId, defaultStudioId),
    getHelpRules(defaultStudioId),
    getPersonalWorkCalendarMonthData(userId, defaultStudioId, month.monthKey),
  ]);

  const defaultTab = tabParam === "studio" ? "studio" : "personal";

  return (
    <>
      <DailySignalsBanner signals={data.dailySignals} currentUserId={userId} userRole={userRole} />
      <AdminDashboardClient
        defaultStudioId={defaultStudioId}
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
          unresolvedMissedCheckout: data.unresolvedMissedCheckout,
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
