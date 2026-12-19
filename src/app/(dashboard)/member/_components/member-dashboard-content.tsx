import { ActiveAnnouncementsClient } from "@/components/widgets/active-announcements-client";
import { DailySignalsBanner } from "@/components/widgets/daily-signals-banner";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import { getMemberDashboardData, parseMonthKey } from "@/data/member-dashboard";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/attendance/checkout-policy";
import { getHelpRules } from "@/lib/signals/default-help-rules";
import { MemberCheckinCard } from "./checkin-card";
import { MemberOverviewClient } from "./member-overview-client";
import { MemberAdminNotesCard, MemberSidebarExtras } from "./qr-card-panel";
import { InternAndHistory } from "./intern-and-history";

type Props = {
  userId: string;
  userRole: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  defaultStudioId: string | null;
};

/** Async Member dashboard data sections streamed inside Suspense. */
export async function MemberDashboardContent({
  userId,
  userRole,
  defaultStudioId,
}: Props) {
  const month = parseMonthKey(undefined);
  const [data, helpRules, initialCalendarData] = await Promise.all([
    getMemberDashboardData(userId),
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

      <MemberOverviewClient
        memberStatus={data.memberStatus}
        initialMonthKey={month.monthKey}
        initialMonthLabel={data.monthLabel}
        initialSummary={data.summary}
        initialLateMakeupMinutes={data.lateMakeupMinutes}
        annualLeaveBalance={data.annualLeaveBalance}
        workDayBalance={data.workDayBalance}
        initialCalendarData={initialCalendarData}
        leftColumn={
          <>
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
          </>
        }
      />

      <MemberSidebarExtras picketDay={data.picketDay} hasQrCredential={Boolean(data.qrCredential)} />
      <InternAndHistory internProfile={data.internProfile} recentAttendance={data.recentAttendance} />
    </>
  );
}
