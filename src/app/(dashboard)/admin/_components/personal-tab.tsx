"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle, Calendar, CalendarDays, ClipboardCheck, Clock3, HeartPulse, Home, QrCode, ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { StatCard } from "@/components/shared/card/stat-card";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { ActiveAnnouncementsClient } from "@/components/widgets/active-announcements-client";
import { PersonalWorkCalendarClient } from "@/components/widgets/personal-work-calendar-client";
import type { AttendanceSummary } from "@/lib/attendance/attendance-report";
import { cn } from "@/lib/infra/utils";
import type { PersonalCalendarMonthData } from "@/lib/calendar/calendar";
import { fetchPersonalMonthlySummaryAction } from "@/app/(dashboard)/member/_actions/calendar-actions";
import { createPersonalQrCredentialAction } from "@/app/(dashboard)/member/_actions/qr";
import type { AdminDashboardData } from "./admin-dashboard-types";
import { ApprovalsSummaryCard } from "./approvals-summary-card";
import { PersonalTodayCard } from "./personal-today-card";
import { StudioCheckInRankCard } from "./studio-checkin-rank-card";

export function PersonalTab({
  data,
  isWfhMode,
  isCheckoutLocked,
  checkoutAvailableTime,
  rulesWfoContent,
  rulesPlanContent,
  rulesReportContent,
  initialCalendarData,
}: {
  data: AdminDashboardData;
  isWfhMode: boolean;
  isCheckoutLocked: boolean;
  checkoutAvailableTime: string | null;
  rulesWfoContent?: string;
  rulesPlanContent?: string;
  rulesReportContent?: string;
  initialCalendarData: PersonalCalendarMonthData;
}) {
  const initialMonthKey = initialCalendarData.monthKey;
  const [activeMonthKey, setActiveMonthKey] = useState(initialMonthKey);
  const [summaryCache, setSummaryCache] = useState<
    Record<string, { monthLabel: string; summary: AttendanceSummary }>
  >(() => ({
    [initialMonthKey]: { monthLabel: data.monthLabel, summary: data.personalSummary },
  }));
  const [isPending, startTransition] = useTransition();

  const currentStats = summaryCache[activeMonthKey] ?? {
    monthLabel: data.monthLabel,
    summary: data.personalSummary,
  };

  const handleMonthChange = (nextMonthKey: string) => {
    setActiveMonthKey(nextMonthKey);
    if (summaryCache[nextMonthKey]) return;

    startTransition(async () => {
      const res = await fetchPersonalMonthlySummaryAction({ monthKey: nextMonthKey });
      setSummaryCache((prev) => ({
        ...prev,
        [res.monthKey]: { monthLabel: res.monthLabel, summary: res.summary },
      }));
    });
  };

  const monthName = currentStats.monthLabel.split(" ")[0];
  const personalMetrics = [
    { label: `Attendance ${monthName}`, value: currentStats.summary.total, icon: ClipboardCheck, color: "text-blue-700 dark:text-blue-400" },
    { label: `WFH ${monthName}`, value: currentStats.summary.wfh, icon: Home, color: "text-sky-700 dark:text-sky-400" },
    { label: `Sick Days ${monthName}`, value: currentStats.summary.sick, icon: HeartPulse, color: "text-violet-700 dark:text-violet-400" },
    { label: `Leave ${monthName}`, value: currentStats.summary.leave, icon: Calendar, color: "text-emerald-700 dark:text-emerald-400" },
    { label: `Late Days ${monthName}`, value: currentStats.summary.late, icon: Clock3, color: "text-orange-700 dark:text-orange-400" },
    { label: `Alpha Days ${monthName}`, value: currentStats.summary.alpha, icon: AlertTriangle, color: "text-red-700 dark:text-red-400" },
    { label: "Annual Leave Balance", value: data.personalAnnualLeaveBalance ?? 0, icon: CalendarDays, color: "text-blue-700 dark:text-blue-400" },
    {
      label: "Workday Balance",
      value: data.personalWorkDayBalance,
      icon: ShieldCheck,
      color: data.personalWorkDayBalance < 0 ? "text-red-700 dark:text-red-400" : data.personalWorkDayBalance > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-700 dark:text-zinc-300",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <ActiveAnnouncementsClient announcements={data.activeAnnouncements} />

      {data.hasQrCredential ? (
        <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm animate-in fade-in duration-200 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center gap-3 text-sm text-zinc-650 dark:text-zinc-400">
            <div className="flex size-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
              <QrCode className="size-4 text-zinc-500" />
            </div>
            <div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">Your active QR Card is ready.</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Use this card for your personal WFO attendance.</p>
            </div>
          </div>
          <Link href="/member/qr-card" prefetch={false} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 text-xs flex items-center gap-1.5 cursor-pointer font-sans")}>
            <QrCode className="size-3.5" />
            View My Card
          </Link>
        </div>
      ) : (
        <Card className="shadow-none border-dashed border-2 border-zinc-200 dark:border-zinc-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-zinc-900 dark:text-zinc-50 text-base">
              <QrCode className="size-5 text-zinc-750 dark:text-zinc-400 animate-pulse" />
              Setup Your QR Card
            </CardTitle>
            <CardDescription className="text-zinc-550 dark:text-zinc-450 text-xs">
              Activate your QR Card once to check in at the studio.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <form action={createPersonalQrCredentialAction}>
              <SubmitButton size="sm" icon={<ShieldCheck className="size-4" />} loadingText="Activating..." className="w-full sm:w-auto bg-zinc-950 text-white hover:bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold cursor-pointer">
                Activate QR Card
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      )}

      <ApprovalsSummaryCard
        pendingRequestsCount={data.pendingRequestList?.length || 0}
        pendingCorrectionsCount={data.pendingCorrectionList?.length || 0}
      />

      <section className={cn("grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8 my-6 animate-in fade-in-50 duration-200 transition-opacity", isPending && "opacity-60")}>
        {personalMetrics.map((metric) => (
          <HoverCard key={metric.label}>
            <HoverCardTrigger
              render={
                <StatCard
                  className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                  label={metric.label}
                  value={metric.value.toLocaleString("id-ID")}
                  icon={metric.icon}
                  color={metric.color}
                />
              }
            />
            <HoverCardContent side="top" align="center" className="w-auto px-3 py-1.5 text-xs">
              <span className="font-semibold">{metric.label}:</span> <span className={cn("font-bold", metric.color)}>{metric.value}</span>
            </HoverCardContent>
          </HoverCard>
        ))}
      </section>

      <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_2fr]">
        <div className="flex flex-col gap-6 min-h-0 lg:h-full">
          <PersonalTodayCard
            todayRecord={data.todayRecord}
            isWfhMode={isWfhMode}
            isCheckoutLocked={isCheckoutLocked}
            checkoutAvailableTime={checkoutAvailableTime}
            rulesWfoContent={rulesWfoContent}
            rulesPlanContent={rulesPlanContent}
            rulesReportContent={rulesReportContent}
            unresolvedMissedCheckout={data.unresolvedMissedCheckout}
          />
          <StudioCheckInRankCard
            studioName={data.studio?.name}
            records={data.recentAttendance}
          />
        </div>
        <PersonalWorkCalendarClient
          className="h-full"
          initialData={initialCalendarData}
          initialMonthKey={initialMonthKey}
          onMonthChange={handleMonthChange}
        />
      </div>
    </div>
  );
}
