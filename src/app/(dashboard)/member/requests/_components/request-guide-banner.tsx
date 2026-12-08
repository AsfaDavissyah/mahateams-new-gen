"use client";

import { AlertCircle } from "lucide-react";
import type { RequestType } from "@/components/ui/calendar-presets";

type Variant = "blue" | "emerald" | "violet" | "amber" | "rose";

const VARIANT_CLASSES: Record<Variant, string> = {
  amber:
    "border-amber-200 bg-amber-50/50 text-amber-800 dark:border-amber-900/30 dark:bg-amber-950/10 dark:text-amber-300",
  violet:
    "border-violet-200 bg-violet-50/50 text-violet-800 dark:border-violet-900/30 dark:bg-violet-950/10 dark:text-violet-300",
  emerald:
    "border-emerald-200 bg-emerald-50/50 text-emerald-800 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-emerald-300",
  rose: "border-red-200 bg-red-50/50 text-red-800 dark:border-red-900/30 dark:bg-red-950/10 dark:text-red-300",
  blue: "border-blue-200 bg-blue-50/50 text-blue-800 dark:border-blue-900/30 dark:bg-blue-950/10 dark:text-blue-300",
};

const REQUEST_TERMS: Record<string, { title: string; desc: string; variant: Variant }> = {
  PERMISSION: {
    title: "Personal Leave Terms",
    desc: "Must be requested at least 1 day in advance before the work day begins. No supporting document required.",
    variant: "amber",
  },
  SICK: {
    title: "Sick Leave Terms",
    desc: "Can be submitted on the same day only (Today). A supporting document is required, and an approved request does not create workday debt.",
    variant: "violet",
  },
  DISPENSATION: {
    title: "Dispensation Terms",
    desc: "Requires uploading an official support document (assignment letter, invitation, etc.). This status does not affect workday balance.",
    variant: "emerald",
  },
  LEAVE: {
    title: "Annual Leave Terms",
    desc: "Must be requested at least 1 day in advance. Once approved, the system decrements your Annual Leave Balance.",
    variant: "rose",
  },
  WFH: {
    title: "Work From Home Terms",
    desc: "Only available to Team members (Interns are not allowed). You must write your morning WFH work plan on the day.",
    variant: "blue",
  },
};

/** Terms summary alert and mentor contact reminder for the selected request type. */
export function RequestGuideBanner({ selectedType }: { selectedType: RequestType }) {
  const guide = REQUEST_TERMS[selectedType];

  return (
    <>
      {guide && (
        <div className={`flex gap-2 rounded-lg border p-3 text-xs leading-relaxed animate-in fade-in duration-200 ${VARIANT_CLASSES[guide.variant]}`}>
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">{guide.title}:</span> {guide.desc}
          </div>
        </div>
      )}

      <div className="flex gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/40 p-2.5 text-xs text-zinc-600 dark:text-zinc-400">
        <AlertCircle className="size-4 shrink-0 mt-0.5 text-zinc-500" />
        <span>If you cannot attend, please contact your mentor or lead first.</span>
      </div>
    </>
  );
}
