"use client";

import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import { PersonalWorkCalendarClient } from "@/components/widgets/personal-work-calendar-client";
import type { AttendanceSummary } from "@/lib/attendance/attendance-report";
import type { PersonalCalendarMonthData } from "@/lib/calendar/calendar";
import { cn } from "@/lib/infra/utils";
import { fetchPersonalMonthlySummaryAction } from "../_actions/calendar-actions";
import { MemberMonthlySummary } from "./monthly-summary";

type MonthStatsEntry = {
  monthLabel: string;
  summary: AttendanceSummary;
  lateMakeupMinutes: number;
};

export function MemberOverviewClient({
  memberStatus,
  initialMonthKey,
  initialMonthLabel,
  initialSummary,
  initialLateMakeupMinutes,
  annualLeaveBalance,
  workDayBalance,
  initialCalendarData,
  leftColumn,
}: {
  memberStatus: string;
  initialMonthKey: string;
  initialMonthLabel: string;
  initialSummary: AttendanceSummary;
  initialLateMakeupMinutes: number;
  annualLeaveBalance: number;
  workDayBalance: number;
  initialCalendarData: PersonalCalendarMonthData;
  leftColumn: ReactNode;
}) {
  const [activeMonthKey, setActiveMonthKey] = useState(initialMonthKey);
  const [summaryCache, setSummaryCache] = useState<Record<string, MonthStatsEntry>>(() => ({
    [initialMonthKey]: {
      monthLabel: initialMonthLabel,
      summary: initialSummary,
      lateMakeupMinutes: initialLateMakeupMinutes,
    },
  }));
  const [isPending, startTransition] = useTransition();

  const currentStats = summaryCache[activeMonthKey] ?? {
    monthLabel: initialMonthLabel,
    summary: initialSummary,
    lateMakeupMinutes: initialLateMakeupMinutes,
  };

  const handleMonthChange = (nextMonthKey: string) => {
    setActiveMonthKey(nextMonthKey);
    if (summaryCache[nextMonthKey]) return;

    startTransition(async () => {
      const res = await fetchPersonalMonthlySummaryAction({ monthKey: nextMonthKey });
      setSummaryCache((prev) => ({
        ...prev,
        [res.monthKey]: {
          monthLabel: res.monthLabel,
          summary: res.summary,
          lateMakeupMinutes: res.lateMakeupMinutes,
        },
      }));
    });
  };

  return (
    <>
      <div className={cn("transition-opacity duration-150", isPending && "opacity-60")}>
        <MemberMonthlySummary
          memberStatus={memberStatus}
          monthLabel={currentStats.monthLabel}
          summary={currentStats.summary}
          lateMakeupMinutes={currentStats.lateMakeupMinutes}
          annualLeaveBalance={annualLeaveBalance}
          workDayBalance={workDayBalance}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_2fr] my-6">
        <div className="space-y-6">{leftColumn}</div>
        <PersonalWorkCalendarClient
          initialData={initialCalendarData}
          initialMonthKey={initialMonthKey}
          onMonthChange={handleMonthChange}
        />
      </div>
    </>
  );
}
