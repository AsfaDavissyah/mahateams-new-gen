import {
  AlertTriangle, Calendar, CalendarDays, CheckCircle2, Clock3, FileText, HeartPulse, Home, ShieldCheck,
} from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { StatCard } from "@/components/shared/card/stat-card";
import { cn } from "@/lib/infra/utils";
import type { AttendanceSummary } from "@/lib/attendance/attendance-report";

export function MemberMonthlySummary({
  memberStatus,
  monthLabel,
  summary,
  lateMakeupMinutes,
  annualLeaveBalance,
  workDayBalance,
}: {
  memberStatus: string;
  monthLabel: string;
  summary: AttendanceSummary;
  lateMakeupMinutes: number;
  annualLeaveBalance: number;
  workDayBalance: number;
}) {
  const monthName = monthLabel.split(" ")[0];
  const balanceColor =
    workDayBalance < 0 ? "text-red-700 dark:text-red-400" : workDayBalance > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-700 dark:text-zinc-300";
  const balanceSub =
    workDayBalance < 0 ? `Owed ${Math.abs(workDayBalance)} d` : workDayBalance > 0 ? `Surplus ${workDayBalance} d` : "None";
  const lateSub = lateMakeupMinutes > 0 ? `Owed: ${lateMakeupMinutes} m` : "None";

  const metrics =
    memberStatus === "INTERN"
      ? [
          { label: `Attendance ${monthName}`, value: summary.total, icon: CheckCircle2, color: "text-blue-700 dark:text-blue-400" },
          { label: `Sick Leave ${monthName}`, value: summary.sick, icon: HeartPulse, color: "text-violet-700 dark:text-violet-400" },
          { label: `Permission ${monthName}`, value: summary.permission + summary.dispensation, icon: FileText, color: "text-teal-700 dark:text-teal-400" },
          { label: `Late ${monthName}`, value: summary.late, subValue: lateSub, icon: Clock3, color: "text-orange-700 dark:text-orange-400" },
          { label: `Alpha ${monthName}`, value: summary.alpha, icon: AlertTriangle, color: "text-red-700 dark:text-red-400" },
          { label: "Workday Balance", value: workDayBalance, subValue: balanceSub, icon: ShieldCheck, color: balanceColor },
        ]
      : [
          { label: `Attendance ${monthName}`, value: summary.total, icon: CheckCircle2, color: "text-blue-700 dark:text-blue-400" },
          { label: `WFH ${monthName}`, value: summary.wfh, icon: Home, color: "text-sky-700 dark:text-sky-400" },
          { label: `Sick Leave ${monthName}`, value: summary.sick, icon: HeartPulse, color: "text-violet-700 dark:text-violet-400" },
          { label: `Leave ${monthName}`, value: summary.leave, icon: Calendar, color: "text-emerald-700 dark:text-emerald-400" },
          { label: `Late ${monthName}`, value: summary.late, subValue: lateSub, icon: Clock3, color: "text-orange-700 dark:text-orange-400" },
          { label: `Alpha ${monthName}`, value: summary.alpha, icon: AlertTriangle, color: "text-red-700 dark:text-red-400" },
          { label: "Annual Leave Balance", value: annualLeaveBalance, subValue: `${annualLeaveBalance} days remaining`, icon: CalendarDays, color: "text-blue-700 dark:text-blue-400" },
          { label: "Workday Balance", value: workDayBalance, subValue: balanceSub, icon: ShieldCheck, color: balanceColor },
        ];

  return (
    <section
      className={cn(
        "grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-2 my-6 animate-in fade-in-50 duration-200",
        metrics.length === 6 ? "md:grid-cols-3 xl:grid-cols-6" : "md:grid-cols-4 xl:grid-cols-8"
      )}
    >
      {metrics.map((metric) => (
        <HoverCard key={metric.label}>
          <HoverCardTrigger
            render={
              <StatCard
                className="h-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                label={metric.label}
                value={metric.value.toLocaleString("id-ID")}
                hint={metric.subValue}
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
  );
}
