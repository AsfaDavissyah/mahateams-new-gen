import { ActiveAnnouncementsClient } from "@/components/widgets/active-announcements-client";
import { DailySignalsBanner } from "@/components/widgets/daily-signals-banner";
import { PersonalWorkCalendarClient } from "@/components/widgets/personal-work-calendar-client";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import { getMemberDashboardData, parseMonthKey } from "@/data/member-dashboard";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/attendance/checkout-policy";
import { getHelpRules } from "@/lib/signals/default-help-rules";
import { MemberMonthlySummary } from "./monthly-summary";
import { MemberCheckinCard } from "./checkin-card";
import { MemberAdminNotesCard, MemberSidebarExtras } from "./qr-card-panel";
import { InternAndHistory } from "./intern-and-history";

type Props = {
  userId: string;
  userRole: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  defaultStudioId: string | null;
  monthParam?: string;
};

/** Async Member dashboard data sections streamed inside Suspense. */
export async function MemberDashboardContent({
  userId,
  userRole,
  defaultStudioId,
  monthParam,
}: Props) {
  const month = parseMonthKey(monthParam);
  const [data, helpRules, initialCalendarData] = await Promise.all([
    getMemberDashboardData(userId, monthParam),
    getHelpRules(defaultStudioId),
    getPersonalWorkCalendarMonthData(userId, defaultStudioId, month.monthKey),
  ]);

  const isWfhMode = data.todayRecord
    ? data.todayRecord.workMode === "WFH"
    : data.todaySchedule?.workMode === "WFH";
  const checkoutEligibility =
    data.todayRecord?.checkInAt && !data.todayRecord.checkOutAt
      ? getCheckoutEligibility({ checkInAt: data.todayRecord.checkInAt, policy: data.attendancePolicy })
      : null;
  const isCheckoutLocked = Boolean(checkoutEligibility && !checkoutEligibility.isAllowed);
  const checkoutAvailableTime = checkoutEligibility
    ? formatMinutesAsClock(checkoutEligibility.allowedCheckoutMinutes)
    : null;

  return (
    <>
      <DailySignalsBanner signals={data.dailySignals} currentUserId={userId} userRole={userRole} />
      <ActiveAnnouncementsClient announcements={data.announcements} />

      <MemberMonthlySummary
        memberStatus={data.memberStatus}
        monthLabel={data.monthLabel}
        summary={data.summary}
        lateMakeupMinutes={data.lateMakeupMinutes}
        annualLeaveBalance={data.annualLeaveBalance}
        workDayBalance={data.workDayBalance}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_2fr] my-6">
        <div className="space-y-6">
          <MemberCheckinCard
            todayRecord={data.todayRecord}
            isWfhMode={isWfhMode}
            isCheckoutLocked={isCheckoutLocked}
            checkoutAvailableTime={checkoutAvailableTime}
            rulesWfoContent={helpRules.rules_wfo}
            rulesPlanContent={helpRules.rules_wfh_plan}
            rulesReportContent={helpRules.rules_wfh_report}
            unresolvedMissedCheckout={data.unresolvedMissedCheckout}
          />
          <MemberAdminNotesCard notes={data.notes} />
        </div>
        <PersonalWorkCalendarClient initialData={initialCalendarData} initialMonthKey={month.monthKey} />
      </div>

      <MemberSidebarExtras picketDay={data.picketDay} hasQrCredential={Boolean(data.qrCredential)} />
      <InternAndHistory internProfile={data.internProfile} recentAttendance={data.recentAttendance} />
    </>
  );
}
