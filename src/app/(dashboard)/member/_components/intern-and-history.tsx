import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SectionCard } from "@/components/shared/card/section-card";
import { TableCard } from "@/components/shared/card/table-card";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { formatDate } from "@/lib/calendar/dates";
import { ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_STYLE } from "@/lib/signals/labels";
import { cn } from "@/lib/infra/utils";

type InternProfile = {
  startDate: Date;
  endDate: Date;
  mentor: { name: string; email: string } | null;
} | null;

type RecentAttendanceRow = {
  id: string;
  attendanceDate: Date;
  workMode: string;
  status: string;
  ownerStudio: { name: string };
};

export function InternAndHistory({
  internProfile,
  recentAttendance,
}: {
  internProfile: InternProfile;
  recentAttendance: RecentAttendanceRow[];
}) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.35fr_0.65fr] mt-6">
      {internProfile ? (
        <SectionCard title="Internship Supervision" description="Mentor information and remaining internship period">
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="rounded-md border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-3 flex flex-col gap-1">
              <p className="text-[10px] uppercase tracking-wider font-bold text-zinc-400">Supervisor / Mentor</p>
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {internProfile.mentor?.name ?? "Not assigned yet"}
              </p>
              {internProfile.mentor?.email && <p className="text-xs text-zinc-500">{internProfile.mentor.email}</p>}
            </div>

            {(() => {
              const start = new Date(internProfile.startDate);
              const end = new Date(internProfile.endDate);
              const startUTC = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
              const endUTC = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
              const todayObj = dateOnlyFromKey(getJakartaDateKey(new Date()));
              const todayUTC = Date.UTC(todayObj.getUTCFullYear(), todayObj.getUTCMonth(), todayObj.getUTCDate());

              const daysRemaining = Math.round((endUTC - todayUTC) / (1000 * 60 * 60 * 24));
              const totalDays = Math.max(1, Math.round((endUTC - startUTC) / (1000 * 60 * 60 * 24)));
              const passedDays = Math.max(0, Math.min(totalDays, Math.round((todayUTC - startUTC) / (1000 * 60 * 60 * 24))));
              const percent = Math.min(100, Math.max(0, Math.round((passedDays / totalDays) * 100)));

              const isOverdue = daysRemaining < -3;
              const isGracePeriod = daysRemaining < 0 && daysRemaining >= -3;
              const isEndingToday = daysRemaining === 0;
              const daysLabel = isOverdue
                ? `Overdue (${Math.abs(daysRemaining)}d past)`
                : isGracePeriod
                ? `Grace Period Day ${Math.min(3, Math.abs(daysRemaining))}/3`
                : isEndingToday
                ? "Ends Today"
                : `${daysRemaining} Day${daysRemaining > 1 ? "s" : ""} Left`;

              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">Internship Period</span>
                    <span className={cn("font-semibold", isOverdue || isGracePeriod ? "text-rose-600 dark:text-rose-400" : isEndingToday ? "text-amber-600 dark:text-amber-400" : "text-zinc-700 dark:text-zinc-300")}>
                      {daysLabel}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all" style={{ width: `${percent}%` }} />
                    </div>
                    <div className="flex justify-between text-[9px] text-zinc-400">
                      <span>{start.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
                      <span className="font-bold text-zinc-600 dark:text-zinc-400">{percent}% completed</span>
                      <span>{end.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </SectionCard>
      ) : null}

      <div className={cn(!internProfile && "lg:col-span-2")}>
        <TableCard title="My Attendance History" description="Recent records for the logged-in account.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Default Studio</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentAttendance.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="p-0"><EmptyState title="No attendance records yet." /></TableCell>
                </TableRow>
              ) : (
                recentAttendance.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{formatDate(item.attendanceDate)}</TableCell>
                    <TableCell>{item.ownerStudio.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300">{item.workMode}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={ATTENDANCE_STATUS_STYLE[item.status]}>
                        {ATTENDANCE_STATUS_LABEL[item.status] ?? item.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableCard>
      </div>
    </div>
  );
}
