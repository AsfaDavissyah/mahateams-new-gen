import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import {
  getMonthlyPersonalSchedules,
  getTodayPersonalSchedule,
} from "@/data/schedules";
import { getMonthRange } from "@/lib/attendance-report";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance-time";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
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

  return (
    <>
      <PageHeader badge="Personal Schedule" title="My Schedule" description="Personal WFO/WFH work schedule configured by Super Admin." />
      <div className="grid gap-4">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="size-5 text-blue-700 dark:text-blue-400" />
              Today&apos;s Work Status
            </CardTitle>
            <CardDescription>
              If no custom schedule is set, work mode follows default studio settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={todaySchedule?.workMode === "WFH" ? "secondary" : "outline"}>
              {todaySchedule?.workMode ?? "WFO"}
            </Badge>
            {todaySchedule?.note ? (
              <p className="mt-2 text-sm text-zinc-500">{todaySchedule.note.replace("WFH diatur oleh Super Admin", "WFH set by Super Admin")}</p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Custom Schedules This Month</CardTitle>
            <CardDescription>
              List of personal schedules overriding default settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Studio</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {personalSchedules.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="p-0">
                      <EmptyState title="No custom personal schedules for this month." />
                    </TableCell>
                  </TableRow>
                ) : (
                  personalSchedules.map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell>{formatDate(schedule.workDate)}</TableCell>
                      <TableCell>
                        <Badge variant={schedule.workMode === "WFH" ? "secondary" : "outline"}>
                          {schedule.workMode}
                        </Badge>
                      </TableCell>
                      <TableCell>{schedule.studio?.name ?? currentUser.defaultStudio?.name ?? "-"}</TableCell>
                      <TableCell>{schedule.note?.replace("WFH diatur oleh Super Admin", "WFH set by Super Admin") ?? "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

