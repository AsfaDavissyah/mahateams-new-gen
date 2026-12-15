"use client";

import { useState } from "react";
import { User, Users } from "lucide-react";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/attendance/checkout-policy";
import { cn } from "@/lib/infra/utils";
import type { AdminDashboardProps } from "./_components/admin-dashboard-types";
import { PersonalTab } from "./_components/personal-tab";
import { StudioMonitor } from "./_components/studio-monitor";

export function AdminDashboardClient({
  defaultStudioId,
  defaultTab = "personal",
  data,
  rulesWfoContent,
  rulesPlanContent,
  rulesReportContent,
  initialCalendarData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"personal" | "studio">(() => defaultTab ?? "personal");
  const isWfhMode = data.todaySchedule?.workMode === "WFH" || data.todayRecord?.workMode === "WFH";
  const checkoutEligibility =
    data.todayRecord?.checkInAt && !data.todayRecord.checkOutAt
      ? getCheckoutEligibility({ checkInAt: data.todayRecord.checkInAt, policy: data.attendancePolicy })
      : null;
  const isCheckoutLocked = Boolean(checkoutEligibility && !checkoutEligibility.isAllowed);
  const checkoutAvailableTime = checkoutEligibility
    ? formatMinutesAsClock(checkoutEligibility.allowedCheckoutMinutes)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex border-b border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setActiveTab("personal")}
          className={cn(
            "px-4 py-2.5 text-sm font-semibold border-b-2 -mb-[2px] transition-colors flex items-center gap-2 cursor-pointer bg-transparent",
            activeTab === "personal"
              ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100 font-bold"
              : "border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:border-zinc-700"
          )}
        >
          <User className={cn("size-4", activeTab === "personal" ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500")} />
          My Activity
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("studio")}
          className={cn(
            "px-4 py-2.5 text-sm font-semibold border-b-2 -mb-[2px] transition-colors flex items-center gap-2 cursor-pointer bg-transparent",
            activeTab === "studio"
              ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100 font-bold"
              : "border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:border-zinc-700"
          )}
        >
          <Users className={cn("size-4", activeTab === "studio" ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500")} />
          Studio Management
        </button>
      </div>

      {activeTab === "personal" && (
        <PersonalTab
          data={data}
          isWfhMode={isWfhMode}
          isCheckoutLocked={isCheckoutLocked}
          checkoutAvailableTime={checkoutAvailableTime}
          rulesWfoContent={rulesWfoContent}
          rulesPlanContent={rulesPlanContent}
          rulesReportContent={rulesReportContent}
          initialCalendarData={initialCalendarData}
        />
      )}

      {activeTab === "studio" && (
        <StudioMonitor defaultStudioId={defaultStudioId} data={data} />
      )}
    </div>
  );
}
