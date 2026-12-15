import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { InfoBanner } from "@/components/shared/card/info-banner";
import { PageHeader } from "@/components/shared/page-header";
import { getTodayMoodRecord } from "@/data/attendance";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { getDashboardPath, requireUser } from "@/lib/auth/auth";
import { formatDate } from "@/lib/calendar/dates";
import { findUnresolvedMissedCheckoutRecord } from "@/lib/attendance/missed-checkout-notify";
import { MoodClient } from "./mood-client";

export default async function MemberMoodPage() {
  const currentUser = await requireUser();

  if (currentUser.role === "SUPER_ADMIN") {
    redirect("/super-admin");
  }

  const todayKey = getJakartaDateKey(new Date());
  const todayDate = dateOnlyFromKey(todayKey);

  const [todayRecord, missedRecord] = await Promise.all([
    getTodayMoodRecord(currentUser.id, todayDate),
    findUnresolvedMissedCheckoutRecord(currentUser.id, todayDate),
  ]);

  const dashboardPath = getDashboardPath(currentUser.role);

  // Validasi: User harus punya attendance record untuk tanggal hari ini yang sudah check-in / submit plan
  if (!todayRecord || (!todayRecord.checkInAt && !todayRecord.wfhPlan)) {
    redirect(dashboardPath);
  }

  return (
    <>
      <PageHeader badge="Daily Mood" title="Set Daily Mood" description="Update your mood and focus area for today after attendance." />
      {missedRecord && (
        <div className="max-w-xl mx-auto pt-2">
          <InfoBanner
            tone="warning"
            icon={AlertTriangle}
            title="Missed Check-out Reminder"
            description={`You did not check out on ${formatDate(missedRecord.attendanceDate)}. Today's check-in is saved, and you can submit an attendance correction whenever ready.`}
            action={
              <Link
                href={`/member/corrections?recordId=${missedRecord.id}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Submit Correction
              </Link>
            }
          />
        </div>
      )}
      <div className="py-4">
        <MoodClient
          initialMood={todayRecord.mood}
          initialMoodNote={todayRecord.moodNote}
          dashboardPath={missedRecord ? `${dashboardPath}?warning=missed-checkout` : dashboardPath}
        />
      </div>
    </>
  );
}
