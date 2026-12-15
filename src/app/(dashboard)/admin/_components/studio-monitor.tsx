"use client";

import Link from "next/link";
import { AlertTriangle, Brush, ClipboardCheck, Clock3, HeartPulse, Home, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { InfoBanner } from "@/components/shared/card/info-banner";
import { SectionCard } from "@/components/shared/card/section-card";
import { StatCard } from "@/components/shared/card/stat-card";
import { TableCard } from "@/components/shared/card/table-card";
import { DashboardCharts } from "@/components/widgets/dashboard-charts";
import { type AdminDashboardData, formatTime, statusColor, statusLabel } from "./admin-dashboard-types";
import { AnnouncementForm } from "./announcement-form";
import { QuickApprove } from "./quick-approve";

export function StudioMonitor({
  defaultStudioId,
  data,
}: {
  defaultStudioId: string | null;
  data: AdminDashboardData;
}) {
  const monthName = data.monthLabel.split(" ")[0];
  const reqCount = data.pendingRequestList?.length ?? 0;
  const corrCount = data.pendingCorrectionList?.length ?? 0;
  const studioMetrics = [
    { metricKey: "TOTAL", label: `Team Attendance ${monthName}`, value: data.summary.total, icon: ClipboardCheck, color: "text-blue-700 dark:text-blue-400" },
    { metricKey: "SICK", label: `Team Sick Days ${monthName}`, value: data.summary.sick, icon: HeartPulse, color: "text-violet-700 dark:text-violet-400" },
    { metricKey: "LATE", label: `Team Late Days ${monthName}`, value: data.summary.late, icon: Clock3, color: "text-orange-700 dark:text-orange-400" },
    { metricKey: "ALPHA", label: `Team Alpha Days ${monthName}`, value: data.summary.alpha, icon: AlertTriangle, color: "text-red-700 dark:text-red-400" },
    { metricKey: "WFH", label: `Team WFH ${monthName}`, value: data.summary.wfh, icon: Home, color: "text-sky-700 dark:text-sky-400" },
  ];
  const monthKey = `${data.selectedMonth.year}-${String(data.selectedMonth.monthIndex + 1).padStart(2, "0")}`;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      {(reqCount > 0 || corrCount > 0) && (
        <InfoBanner
          tone="warning"
          icon={ShieldCheck}
          title="Attention Required: Approvals Pending Review"
          description={
            <>
              {reqCount > 0 ? `${reqCount} leave/sick request(s)` : ""}
              {reqCount > 0 && corrCount > 0 ? " and " : ""}
              {corrCount > 0 ? `${corrCount} attendance correction(s)` : ""} await your review for studio approval.
            </>
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              {reqCount > 0 && (
                <Button size="sm" render={<Link href="/admin/requests" prefetch={false} />} className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-8 shadow-xs cursor-pointer">
                  Review Requests ({reqCount})
                </Button>
              )}
              {corrCount > 0 && (
                <Button size="sm" variant="outline" render={<Link href="/admin/corrections" prefetch={false} />} className="border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold h-8 cursor-pointer">
                  Review Corrections ({corrCount})
                </Button>
              )}
            </div>
          }
        />
      )}

      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 my-6 animate-in fade-in-50 duration-200">
        {studioMetrics.map((metric) => (
          <HoverCard key={metric.label}>
            <HoverCardTrigger
              render={
                <Link href={`/laporan-presensi/detail?metric=${metric.metricKey}&month=${monthKey}&studio=${defaultStudioId || "all"}`} prefetch={false} className="block h-full">
                  <StatCard
                    className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800"
                    label={metric.label}
                    value={metric.value.toLocaleString("id-ID")}
                    icon={metric.icon}
                    color={metric.color}
                  />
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
        <DashboardCharts summary={data.summary} dailyTrend={data.dailyTrend} />
      </section>

      <QuickApprove pendingRequestList={data.pendingRequestList} pendingCorrectionList={data.pendingCorrectionList} />

      <div className="grid gap-6 md:grid-cols-3">
        <SectionCard className="md:col-span-2" title="Today's Picket Duty" description="Daily studio clean-up and order responsibility." icon={Brush}>
          {data.picketToday.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">There are no picket duty officers assigned for today.</p>
          ) : (
            <div className="space-y-3">
              {data.picketToday.map((p) => (
                <div key={p.id} className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 text-xs">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-sm text-zinc-900 dark:text-zinc-100">{p.user.name}</span>
                    <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-400 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                      Studio: {p.studio?.name ?? "N/A"}
                    </span>
                  </div>
                  {p.note ? (
                    <div className="mt-2 text-zinc-600 dark:text-zinc-400 italic bg-zinc-100/50 dark:bg-zinc-950/20 p-2 rounded border border-zinc-200/50 dark:border-zinc-800/50">
                      Note: &ldquo;{p.note}&rdquo;
                    </div>
                  ) : (
                    <p className="mt-1 text-[10px] text-zinc-400">No special instructions provided.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
        <AnnouncementForm />
      </div>

      <TableCard title="Today's Team Attendance" description={`Attendance list for studio staff ${data.studio?.name ?? ""} today.`} icon={Users}>
        <DataTable
          data={data.recentAttendance}
          rowKey={(item) => item.id}
          emptyTitle="No staff attendance data for today."
          columns={[
            {
              header: "Name",
              className: "font-medium",
              cell: (item) => (
                <>
                  <div>{item.user.name}</div>
                  <div className="text-xs font-normal text-zinc-500">{item.user.email}</div>
                </>
              ),
            },
            { header: "Attendance Location", cell: (item) => item.locationStudio?.name ?? "No location required" },
            {
              header: "Mode",
              cell: (item) => (
                <Badge variant="outline" className="dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300">{item.workMode}</Badge>
              ),
            },
            {
              header: "Status",
              cell: (item) => (
                <Badge variant="secondary" className={statusColor[item.status]}>{statusLabel[item.status] ?? item.status}</Badge>
              ),
            },
            { header: "Check-in", cell: (item) => formatTime(item.checkInAt) },
            { header: "Check-out", cell: (item) => formatTime(item.checkOutAt) },
          ] satisfies DataTableColumn<(typeof data.recentAttendance)[number]>[]}
        />
      </TableCard>
    </div>
  );
}
