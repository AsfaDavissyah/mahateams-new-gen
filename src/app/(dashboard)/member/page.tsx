import { Suspense } from "react";
import { ConfettiTrigger } from "@/components/widgets/confetti-trigger";
import { ToastNotificationListener } from "@/components/providers/toast-notification-listener";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { attendanceErrorMessages, attendanceSuccessMessages, attendanceWarningMessages } from "@/lib/attendance/attendance-messages";
import { isBirthdayToday } from "@/lib/attendance/attendance-time";
import { requireUser } from "@/lib/auth/auth";
import { MemberDashboardContent } from "./_components/member-dashboard-content";

export default async function MemberDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const [currentUser, params] = await Promise.all([requireUser(), searchParams]);
  const isBirthday = isBirthdayToday(currentUser.birthDate);

  return (
    <>
      <PageHeader
        badge="Welcome, Member"
        title="Member Dashboard"
        description={`Hello ${currentUser.name}. This dashboard focuses on your personal attendance, schedule, QR card, and request submissions.`}
      />
      <ToastNotificationListener
        successMessages={attendanceSuccessMessages}
        errorMessages={attendanceErrorMessages}
        warningMessages={attendanceWarningMessages}
      />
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

      <Suspense
        fallback={
          <div className="space-y-6">
            <PageSkeleton variant="cards" rows={4} />
            <PageSkeleton variant="table" rows={5} />
          </div>
        }
      >
        <MemberDashboardContent
          userId={currentUser.id}
          userRole={currentUser.role}
          defaultStudioId={currentUser.defaultStudioId}
          monthParam={params.month}
        />
      </Suspense>
    </>
  );
}
