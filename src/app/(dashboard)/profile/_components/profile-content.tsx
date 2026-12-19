import { getProfilePageData } from "@/data/profile";
import { getMaxCorrectionDays } from "@/lib/signals/default-help-rules";
import { ProfileAttendanceChartCard } from "./profile-attendance-chart-card";
import { ProfileCalendarCard } from "./profile-calendar-card";
import { ProfileHeroCard, type ProfileHeroUser } from "./profile-hero-card";
import { ProfileRecentActivityCard } from "./profile-recent-activity-card";

export async function ProfileContent({
  user,
  userId,
  defaultStudioId,
  monthKey,
  showHistoryLink,
}: {
  user: ProfileHeroUser;
  userId: string;
  defaultStudioId: string | null;
  monthKey?: string;
  showHistoryLink: boolean;
}) {
  const [data, maxCorrectionDays] = await Promise.all([
    getProfilePageData(userId, defaultStudioId, monthKey),
    getMaxCorrectionDays(),
  ]);
  const overallOnTimeRate =
    data.allTimeSummary.total > 0
      ? Math.round((data.allTimeSummary.onTime / data.allTimeSummary.total) * 100)
      : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr] items-start min-w-0">
      <div className="flex flex-col gap-6 min-w-0">
        <ProfileHeroCard
          user={user}
          onTimeRate={overallOnTimeRate}
          workDayBalance={data.workDayBalance}
          annualLeaveBalance={data.annualLeaveBalance}
        />
        <ProfileRecentActivityCard
          records={data.recentAttendance}
          showHistoryLink={showHistoryLink}
        />
      </div>

      <div className="flex flex-col gap-6 min-w-0">
        <ProfileAttendanceChartCard
          initialMonthKey={data.monthKey}
          monthLabel={data.monthLabel}
          monthlySummary={data.monthlySummary}
          allTimeSummary={data.allTimeSummary}
        />
        <ProfileCalendarCard
          initialData={data.calendarData}
          initialMonthKey={data.monthKey}
          maxCorrectionDays={maxCorrectionDays}
        />
      </div>
    </div>
  );
}
