"use client";

import { useState, useTransition } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import {
  updateStudioPolicyAction,
  updateStudioWeekStartAction,
  upsertWeeklyWorkRulesAction,
} from "./actions";
import {
  DEFAULT_STUDIO_POLICY,
  DISPLAY_ORDER,
  cycleDayState,
  defaultRules,
  type DayRule,
  type StudioPolicy,
  type WorkdayStudio,
} from "./_components/workday-types";
import { StudioPolicyFields } from "./_components/studio-policy-fields";
import { WorkdayRulesGrid } from "./_components/workday-rules-grid";

type Props = {
  studios: WorkdayStudio[];
};

export function WorkdaySettingsClient({ studios }: Props) {
  const [selectedStudioId, setSelectedStudioId] = useState(studios[0]?.id ?? "");
  const [isPending, startTransition] = useTransition();
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  const [rulesMap, setRulesMap] = useState<Record<string, DayRule[]>>(() => {
    const map: Record<string, DayRule[]> = {};
    for (const studio of studios) {
      const defaults = defaultRules();
      map[studio.id] = DISPLAY_ORDER.map(
        (day) => studio.weeklyWorkRules.find((r) => r.dayOfWeek === day) ?? defaults.find((r) => r.dayOfWeek === day)!,
      );
    }
    return map;
  });

  const [weekStartMap, setWeekStartMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const studio of studios) map[studio.id] = studio.weekStartDay;
    return map;
  });

  const [policiesMap, setPoliciesMap] = useState<Record<string, StudioPolicy>>(() => {
    const map: Record<string, StudioPolicy> = {};
    for (const studio of studios) {
      map[studio.id] = studio.policies?.[0] ?? DEFAULT_STUDIO_POLICY;
    }
    return map;
  });

  const currentRules = rulesMap[selectedStudioId] ?? defaultRules();
  const currentWeekStart = weekStartMap[selectedStudioId] ?? 1;
  const currentPolicy = policiesMap[selectedStudioId] ?? DEFAULT_STUDIO_POLICY;

  function toggleDay(idx: number) {
    setRulesMap((prev) => {
      const rules = [...(prev[selectedStudioId] ?? defaultRules())];
      rules[idx] = cycleDayState(rules[idx]);
      return { ...prev, [selectedStudioId]: rules };
    });
  }

  function updatePolicyField<K extends keyof StudioPolicy>(key: K, value: StudioPolicy[K]) {
    setPoliciesMap((prev) => ({
      ...prev,
      [selectedStudioId]: { ...(prev[selectedStudioId] ?? currentPolicy), [key]: value },
    }));
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let requiredDays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const rule = currentRules.find((r) => r.dayOfWeek === new Date(year, month, d).getDay());
    if (rule?.isWorkday && !rule.isOptional) requiredDays++;
  }
  const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(now);

  function handleSave() {
    setSavedMsg("");
    setError("");
    startTransition(async () => {
      try {
        await upsertWeeklyWorkRulesAction(selectedStudioId, currentRules);
        await updateStudioWeekStartAction(selectedStudioId, currentWeekStart);
        await updateStudioPolicyAction(selectedStudioId, {
          checkInTime: currentPolicy.checkInTime,
          checkOutTime: currentPolicy.checkOutTime,
          graceMinutes: Number(currentPolicy.graceMinutes),
          alphaCutoffTime: currentPolicy.alphaCutoffTime,
        });
        setSavedMsg("All configurations successfully saved.");
        setTimeout(() => setSavedMsg(""), 3000);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to save.");
      }
    });
  }

  return (
    <Card
      id="section-workday"
      className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-none rounded-2xl overflow-hidden scroll-mt-28"
    >
      <CardHeader className="border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
          <Clock className="size-5 text-blue-600 dark:text-blue-400" />
          Studio Workdays &amp; Attendance Policies
        </CardTitle>
        <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Configure weekly workdays, grace period limits, and studio schedule policies.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        {studios.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {studios.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedStudioId(s.id)}
                className={`rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedStudioId === s.id
                    ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                    : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        <StudioPolicyFields policy={currentPolicy} onFieldChange={updatePolicyField} />

        <WorkdayRulesGrid
          rules={currentRules}
          weekStart={currentWeekStart}
          requiredDays={requiredDays}
          monthLabel={monthLabel}
          onToggleDay={toggleDay}
          onWeekStartChange={(val) => setWeekStartMap((prev) => ({ ...prev, [selectedStudioId]: val }))}
        />
      </CardContent>

      <CardFooter className="border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-900/30 px-6 py-4 flex items-center justify-between sm:justify-end gap-3">
        {savedMsg && <p className="text-xs text-emerald-700 font-medium">{savedMsg}</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}
        <Button onClick={handleSave} disabled={isPending} className="font-semibold">
          {isPending ? <LoadingSpinner size={16} className="mr-2" /> : null}
          Save Studio Workday Settings
        </Button>
      </CardFooter>
    </Card>
  );
}
