"use client";

import { Clock, ShieldAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StudioPolicy } from "./workday-types";

type Props = {
  policy: StudioPolicy;
  onFieldChange: <K extends keyof StudioPolicy>(key: K, value: StudioPolicy[K]) => void;
};

/** Grid of studio attendance time limits and late-tolerance inputs. */
export function StudioPolicyFields({ policy, onFieldChange }: Props) {
  return (
    <div id="sub-presence-policy" className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-none scroll-mt-24">
      <div className="mb-4">
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Presence Time &amp; Tolerance Policy (Grace Period)
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Adjust lateness rules and working hours for studio members.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="policy-in" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Check-in Time</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              id="policy-in"
              type="time"
              value={policy.checkInTime}
              onChange={(e) => onFieldChange("checkInTime", e.target.value)}
              className="pl-9 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="policy-out" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Check-out Time</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              id="policy-out"
              type="time"
              value={policy.checkOutTime}
              onChange={(e) => onFieldChange("checkOutTime", e.target.value)}
              className="pl-9 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="policy-grace" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Late Tolerance (Minutes)</Label>
          <div className="relative">
            <ShieldAlert className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              id="policy-grace"
              type="number"
              value={policy.graceMinutes}
              onChange={(e) => onFieldChange("graceMinutes", Number(e.target.value))}
              className="pl-9 text-sm"
              placeholder="10"
              min={0}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="policy-cutoff" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Alpha Cutoff Time</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <Input
              id="policy-cutoff"
              type="time"
              value={policy.alphaCutoffTime}
              onChange={(e) => onFieldChange("alphaCutoffTime", e.target.value)}
              className="pl-9 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
