import { DashboardShell } from "@/components/dashboard-shell";
import { requireAnyRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseMonthKey } from "@/lib/calendar";
import { fetchScheduleDataAction } from "./actions";
import { SchedulesClient } from "./schedules-client";

export const dynamic = "force-dynamic";

export default async function WorkSchedulesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; userId?: string; studioId?: string }>;
}) {
  const [currentUser, params] = await Promise.all([
    requireAnyRole(["SUPER_ADMIN", "ADMIN"]),
    searchParams,
  ]);
  const month = parseMonthKey(params.month);
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";

  const studios = await prisma.studio.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const filterStudioId = isSuperAdmin
    ? params.studioId || (studios[0]?.id ?? "all")
    : currentUser.defaultStudioId ?? "__none__";

  const initialData = await fetchScheduleDataAction({
    monthKey: month.monthKey,
    selectedUserId: params.userId,
    filterStudioId,
  });

  return (
    <DashboardShell
      user={currentUser}
      currentPath="/schedules"
      badge="Team Schedules"
      title="Work Schedules"
      description="Monthly in-studio (WFO) and remote (WFH) work schedules, holidays, and studio events for team members."
    >
      <SchedulesClient
        initialData={initialData}
        initialMonthKey={month.monthKey}
        initialStudioId={filterStudioId}
        isSuperAdmin={isSuperAdmin}
        studios={studios}
      />
    </DashboardShell>
  );
}
