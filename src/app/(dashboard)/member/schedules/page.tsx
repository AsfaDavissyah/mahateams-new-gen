import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/auth";
import {
  getMonthlyPersonalSchedules,
  getTodayPersonalSchedule,
} from "@/data/schedules";
import { getMonthRange } from "@/lib/attendance/attendance-report";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { SectionCard } from "@/components/shared/card/section-card";
import { PageHeader } from "@/components/shared/page-header";
import { formatDate as formatUtcDate } from "@/lib/calendar/dates";
import { PersonalSchedulesList } from "./_components/personal-schedules-list";

function formatDate(date: Date) {
  return formatUtcDate(date, true);
}

export default async function MemberSchedulesPage() {
  const currentUser = await requireUser();
  const { start, endExclusive } = getMonthRange(getJakartaDateKey().slice(0, 7));
  const today = dateOnlyFromKey(getJakartaDateKey());

  const [personalSchedules, todaySchedule] = await Promise.all([
    // endExclusive dikurangi 1 hari karena Prisma query ini pakai `lte` (inclusive).
    getMonthlyPersonalSchedules(
      currentUser.id,
      start,
      new Date(endExclusive.getTime() - 24 * 60 * 60 * 1000)
    ),
    getTodayPersonalSchedule(currentUser.id, today),
  ]);

  const scheduleRows = personalSchedules.map((schedule) => ({
    id: schedule.id,
    dateLabel: formatDate(schedule.workDate),
    workMode: schedule.workMode,
    studioName: schedule.studio?.name ?? currentUser.defaultStudio?.name ?? "-",
    note: schedule.note?.replace("WFH diatur oleh Super Admin", "WFH set by Super Admin") ?? "-",
  }));

  return (
    <>
      <PageHeader badge="Personal Schedule" title="My Schedule" description="Personal WFO/WFH work schedule configured by Super Admin." />
      <div className="grid gap-4">
        <SectionCard icon={CalendarClock} title="Today&apos;s Work Status" description="If no custom schedule is set, work mode follows default studio settings.">
            <Badge variant={todaySchedule?.workMode === "WFH" ? "secondary" : "outline"}>
              {todaySchedule?.workMode ?? "WFO"}
            </Badge>
            {todaySchedule?.note ? (
              <p className="mt-2 text-sm text-zinc-500">{todaySchedule.note.replace("WFH diatur oleh Super Admin", "WFH set by Super Admin")}</p>
            ) : null}
          </SectionCard>

        <PersonalSchedulesList items={scheduleRows} />
      </div>
    </>
  );
}

