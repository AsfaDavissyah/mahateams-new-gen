"use client";

import { useMemo, useState, useTransition } from "react";
import { BarChart3 } from "lucide-react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { MonthPickerDropdown } from "@/components/ui/month-picker-dropdown";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { AttendanceSummary } from "@/lib/attendance/attendance-report";
import { cn } from "@/lib/infra/utils";
import { fetchProfileMonthSummaryAction } from "../actions";

const chartConfig = {
  days: {
    label: "Days",
    color: "hsl(221.2 83.2% 53.3%)",
  },
} satisfies ChartConfig;

const TOGGLE_ITEM_CLASS =
  "text-xs font-semibold px-3 rounded-md cursor-pointer transition-all text-muted-foreground hover:text-foreground hover:bg-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:shadow-xs data-[pressed]:bg-primary data-[pressed]:text-primary-foreground data-[pressed]:shadow-xs";

export function ProfileAttendanceChartCard({
  initialMonthKey,
  monthLabel,
  monthlySummary,
  allTimeSummary,
}: {
  initialMonthKey: string;
  monthLabel: string;
  monthlySummary: AttendanceSummary;
  allTimeSummary: AttendanceSummary;
}) {
  const [period, setPeriod] = useState<"month" | "all">("month");
  const [selectedMonthKey, setSelectedMonthKey] = useState(initialMonthKey);
  const [monthCache, setMonthCache] = useState<
    Record<string, { monthLabel: string; summary: AttendanceSummary }>
  >(() => ({
    [initialMonthKey]: { monthLabel, summary: monthlySummary },
  }));
  const [isPending, startTransition] = useTransition();

  const cachedMonth = monthCache[selectedMonthKey] ?? { monthLabel, summary: monthlySummary };
  const activeSummary = period === "month" ? cachedMonth.summary : allTimeSummary;

  const handleMonthChange = (nextMonthKey: string) => {
    setSelectedMonthKey(nextMonthKey);
    if (monthCache[nextMonthKey]) return;

    startTransition(async () => {
      const data = await fetchProfileMonthSummaryAction({ monthKey: nextMonthKey });
      setMonthCache((prev) => ({
        ...prev,
        [data.monthKey]: { monthLabel: data.monthLabel, summary: data.summary },
      }));
      setSelectedMonthKey(data.monthKey);
    });
  };

  const metrics = useMemo(
    () => [
      { key: "onTime", metric: "On Time", days: activeSummary.onTime, dotClass: "bg-emerald-500", textClass: "text-emerald-700 dark:text-emerald-400" },
      { key: "wfh", metric: "WFH", days: activeSummary.wfh, dotClass: "bg-blue-500", textClass: "text-blue-700 dark:text-blue-400" },
      { key: "late", metric: "Late", days: activeSummary.late, dotClass: "bg-amber-500", textClass: "text-amber-700 dark:text-amber-400" },
      { key: "sick", metric: "Sick", days: activeSummary.sick, dotClass: "bg-violet-500", textClass: "text-violet-700 dark:text-violet-400" },
      { key: "leave", metric: "Leave/Permit", days: activeSummary.leave, dotClass: "bg-sky-500", textClass: "text-sky-700 dark:text-sky-400" },
      { key: "alpha", metric: "Alpha", days: activeSummary.alpha, dotClass: "bg-rose-500", textClass: "text-rose-700 dark:text-rose-400" },
    ],
    [activeSummary],
  );

  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
        <div className="flex flex-col gap-1 min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="size-5 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>Attendance Statistics</span>
            {isPending && <LoadingSpinner size={14} className="text-muted-foreground" />}
          </CardTitle>
          <CardDescription className="text-xs">
            {period === "month"
              ? `Summary for ${cachedMonth.monthLabel}`
              : "Cumulative all-time attendance breakdown"}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {period === "month" && (
            <MonthPickerDropdown
              value={selectedMonthKey}
              onChange={handleMonthChange}
              disabled={isPending}
            />
          )}
          <ToggleGroup
            value={[period]}
            spacing={1}
            size="sm"
            className="bg-muted/80 p-1 rounded-lg border border-border/60"
            onValueChange={(values) => {
              const next = values[values.length - 1];
              if (next === "month" || next === "all") {
                setPeriod(next);
              }
            }}
          >
            <ToggleGroupItem value="month" className={TOGGLE_ITEM_CLASS}>
              Month
            </ToggleGroupItem>
            <ToggleGroupItem value="all" className={TOGGLE_ITEM_CLASS}>
              All
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </CardHeader>

      <CardContent className={cn("pt-4 transition-opacity duration-150", isPending && "opacity-60")}>
        {activeSummary.total === 0 ? (
          <EmptyState
            title={`No attendance statistics recorded for ${period === "month" ? cachedMonth.monthLabel : "all time"}.`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-6 items-center">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square w-full max-h-[260px]">
              <RadarChart data={metrics} margin={{ top: 12, right: 24, bottom: 12, left: 24 }}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
                <PolarGrid className="stroke-border" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <Radar
                  dataKey="days"
                  fill="var(--color-days)"
                  fillOpacity={0.35}
                  stroke="var(--color-days)"
                  strokeWidth={2}
                  dot={{ r: 3, fillOpacity: 1 }}
                />
              </RadarChart>
            </ChartContainer>

            <div className="flex flex-col gap-3 min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Legend &amp; Breakdown
              </div>
              <div className="flex flex-col gap-2">
                {metrics.map((item) => {
                  const pct = activeSummary.total > 0 ? Math.round((item.days / activeSummary.total) * 100) : 0;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span className={cn("size-2.5 rounded-full shrink-0", item.dotClass)} />
                        <span className="font-medium text-foreground truncate">{item.metric}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        <span className={cn("font-bold", item.textClass)}>{item.days}d</span>
                        <span className="text-muted-foreground ml-1">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs">
                <span className="font-medium text-muted-foreground">Total Logged</span>
                <span className="font-bold tabular-nums text-foreground">{activeSummary.total} days</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
