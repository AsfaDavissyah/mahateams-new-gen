import Link from "next/link";
import {
  AlertTriangle,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  HeartPulse,
  Home,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Table, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DailySignalsBanner } from "@/components/widgets/daily-signals-banner";
import { DashboardCharts } from "@/components/widgets/dashboard-charts";
import { InfoBanner } from "@/components/shared/card/info-banner";
import { StatCard } from "@/components/shared/card/stat-card";
import { TableCard } from "@/components/shared/card/table-card";
import { getSuperAdminDashboardData } from "@/data/super-admin-dashboard";
import { normalizeReportMonth } from "@/lib/attendance/attendance-report";
import { ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_STYLE } from "@/lib/signals/labels";
import { RecentAttendanceTableClient } from "./recent-attendance-table-client";
import { SuperAdminOperationsGrid } from "./super-admin-operations-grid";

type Props = {
  monthParam?: string;
  userId: string;
  userRole: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
};

/** Async Super Admin dashboard content streamed inside a Suspense boundary. */
export async function SuperAdminContent({ monthParam, userId, userRole }: Props) {
  const data = await getSuperAdminDashboardData(monthParam);
  const currentMonthKey = normalizeReportMonth(monthParam);

  const metrics = [
    { metricKey: "TOTAL", label: `Total Attendance ${data.monthLabel}`, value: data.attendanceSummary.total, icon: ClipboardCheck, color: "text-blue-700 dark:text-blue-400" },
    { metricKey: "SICK", label: `Sick ${data.monthLabel}`, value: data.attendanceSummary.sick, icon: HeartPulse, color: "text-violet-700 dark:text-violet-400" },
    { metricKey: "LATE", label: `Late ${data.monthLabel}`, value: data.attendanceSummary.late, icon: Clock3, color: "text-orange-700 dark:text-orange-400" },
    { metricKey: "ALPHA", label: `Alpha ${data.monthLabel}`, value: data.attendanceSummary.alpha, icon: AlertTriangle, color: "text-red-700 dark:text-red-400" },
    { metricKey: "WFH", label: `WFH ${data.monthLabel}`, value: data.attendanceSummary.wfh, icon: Home, color: "text-sky-700 dark:text-sky-400" },
    { metricKey: "MINUS_WORKDAYS", label: "Minus Workdays", value: data.workDayBalanceSummary.debt, icon: ShieldAlert, color: "text-red-700 dark:text-red-400" },
  ];

  const serializedRecentAttendance = data.recentAttendance.map((item) => ({
    id: item.id,
    attendanceDate: item.attendanceDate.toISOString(),
    workMode: item.workMode,
    status: item.status,
    wfhPlan: item.wfhPlan,
    wfhReport: item.wfhReport,
    checkInAt: item.checkInAt ? item.checkInAt.toISOString() : null,
    checkOutAt: item.checkOutAt ? item.checkOutAt.toISOString() : null,
    user: item.user,
    ownerStudio: item.ownerStudio,
    locationStudio: item.locationStudio,
  }));

  return (
    <>
      <DailySignalsBanner signals={data.dailySignals} currentUserId={userId} userRole={userRole} />

      {data.pendingRequests > 0 && (
        <div className="my-6">
          <InfoBanner
            tone="warning"
            icon={ClipboardList}
            title="Super Admin Action Required: Pending Requests Awaiting Approval"
            description={`There are ${data.pendingRequests} global leave, sick, or WFH request(s) waiting for Super Admin review and approval.`}
            action={
              <Button size="sm" render={<Link href="/admin/requests" prefetch={false} />} className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-8 shadow-xs cursor-pointer w-full sm:w-auto">
                Review Pending Requests ({data.pendingRequests})
              </Button>
            }
          />
        </div>
      )}

      <div className="space-y-6">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 animate-in fade-in-50 duration-200">
          {metrics.map((metric) => (
            <HoverCard key={metric.label}>
              <HoverCardTrigger
                render={
                  <Link href={`/laporan-presensi/detail?metric=${metric.metricKey}&month=${currentMonthKey}&studio=all`} prefetch={false} className="block h-full">
                    <StatCard className="h-full" label={metric.label} value={metric.value.toLocaleString("en-US")} icon={metric.icon} color={metric.color} />
                  </Link>
                }
              />
              <HoverCardContent side="top" align="center" className="w-auto px-3 py-1.5 text-xs">
                <span className="font-semibold">Klik untuk detail {metric.label}</span>
              </HoverCardContent>
            </HoverCard>
          ))}
        </section>

        <section className="animate-in fade-in-50 duration-200 delay-75">
          <DashboardCharts summary={data.attendanceSummary} dailyTrend={data.dailyTrend} />
        </section>

        <SuperAdminOperationsGrid data={data} />

        <TableCard title="Cross-Studio Team Attendance Today" description="Today's attendance list of staff across Mahative and Kipa studios." icon={Users}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Default Studio</TableHead>
                <TableHead>Attendance Location</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
              </TableRow>
            </TableHeader>
            <RecentAttendanceTableClient records={serializedRecentAttendance} statusColor={ATTENDANCE_STATUS_STYLE} statusLabel={ATTENDANCE_STATUS_LABEL} />
          </Table>
        </TableCard>
      </div>
    </>
  );
}
