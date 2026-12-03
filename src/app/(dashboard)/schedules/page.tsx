import { requireUser } from "@/lib/auth";
import { getActiveStudios } from "@/data/studios";
import { parseMonthKey } from "@/lib/calendar";
import { fetchScheduleDataAction } from "./actions";
import { SchedulesClient } from "./schedules-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export default async function WorkSchedulesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; userId?: string; studioId?: string }>;
}) {
  const [currentUser, params] = await Promise.all([
    requireUser(),
    searchParams,
  ]);
  const month = parseMonthKey(params.month);
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";

  const studios = await getActiveStudios();

  const filterStudioId = isSuperAdmin
    ? params.studioId || (studios[0]?.id ?? "all")
    : currentUser.defaultStudioId ?? "__none__";

  const initialData = await fetchScheduleDataAction({
    monthKey: month.monthKey,
    selectedUserId: params.userId,
    filterStudioId,
  });

  return (
    <>
      <PageHeader badge="Team Schedules" title="Work Schedules" description="Monthly in-studio (WFO) and remote (WFH) work schedules, holidays, and studio events for team members." />
      <SchedulesClient
        initialData={initialData}
        initialMonthKey={month.monthKey}
        initialStudioId={filterStudioId}
        isSuperAdmin={isSuperAdmin}
        studios={studios}
      />
    </>
  );
}
