import { ActiveAnnouncementsClient } from "@/components/active-announcements-client";
import { ConfettiTrigger } from "@/components/confetti-trigger";
import { DailySignalsBanner } from "@/components/daily-signals-banner";
import { PersonalWorkCalendarClient } from "@/components/personal-work-calendar-client";
import { PageHeader } from "@/components/shared/page-header";
import { ToastNotificationListener } from "@/components/toast-notification-listener";
import { getMemberDashboardData, parseMonthKey } from "@/data/member-dashboard";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import { attendanceErrorMessages, attendanceSuccessMessages } from "@/lib/attendance-messages";
import { isBirthdayToday } from "@/lib/attendance-time";
import { requireUser } from "@/lib/auth";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/checkout-policy";
import { getHelpRules } from "@/lib/default-help-rules";
import { MemberMonthlySummary } from "./_components/monthly-summary";
import { MemberCheckinCard } from "./_components/checkin-card";
import { MemberAdminNotesCard, MemberSidebarExtras } from "./_components/qr-card-panel";
import { InternAndHistory } from "./_components/intern-and-history";

export const dynamic = "force-dynamic";

export default async function MemberDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const currentUser = await requireUser();
  const params = await searchParams;
  const month = parseMonthKey(params.month);

  const [data, helpRules, initialCalendarData] = await Promise.all([
    getMemberDashboardData(currentUser.id, params.month),
    getHelpRules(currentUser.defaultStudioId),
    getPersonalWorkCalendarMonthData(currentUser.id, currentUser.defaultStudioId, month.monthKey),
  ]);

  const isBirthday = isBirthdayToday(currentUser.birthDate);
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
      <PageHeader
        badge="Welcome, Member"
        title="Member Dashboard"
        description={`Hello ${currentUser.name}. This dashboard focuses on your personal attendance, schedule, QR card, and request submissions.`}
      />
      <ToastNotificationListener successMessages={attendanceSuccessMessages} errorMessages={attendanceErrorMessages} />
      {isBirthday && (
        <>
          <ConfettiTrigger preset="fireworks" storageKey="user_birthday_confetti" />
          <div className="rounded-xl border border-pink-200 dark:border-pink-900 bg-pink-50 dark:bg-pink-950/20 p-5 text-sm text-pink-850 dark:text-pink-300 mb-6 flex items-center gap-4 shadow-sm">
            <span className="text-3xl">🎂</span>
            <div>
              <h3 className="font-bold text-base text-pink-900 dark:text-pink-400">Happy Birthday, {currentUser.name}! 🎉</h3>
              <p className="text-xs text-pink-700 dark:text-pink-400 mt-0.5">
                Wishing you a wonderful day filled with happiness. Thank you for your amazing contributions to the team!
              </p>
            </div>
          </div>
        </>
      )}

      <DailySignalsBanner signals={data.dailySignals} currentUserId={currentUser.id} userRole={currentUser.role} />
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
