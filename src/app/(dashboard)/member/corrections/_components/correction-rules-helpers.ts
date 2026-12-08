export function parseTimeToMinutes(timeStr: string, fallback: number): number {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return fallback;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export type CorrectionVariant = "amber" | "violet" | "emerald" | "blue" | "rose";

export const CORRECTION_VARIANT_STYLE: Record<CorrectionVariant, string> = {
  amber:
    "border-amber-200 bg-amber-50/50 text-amber-800 dark:border-amber-900/30 dark:bg-amber-950/10 dark:text-amber-300",
  violet:
    "border-violet-200 bg-violet-50/50 text-violet-800 dark:border-violet-900/30 dark:bg-violet-950/10 dark:text-violet-300",
  emerald:
    "border-emerald-200 bg-emerald-50/50 text-emerald-800 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-emerald-300",
  rose: "border-red-200 bg-red-50/50 text-red-800 dark:border-red-900/30 dark:bg-red-950/10 dark:text-red-300",
  blue: "border-blue-200 bg-blue-50/50 text-blue-800 dark:border-blue-900/30 dark:bg-blue-950/10 dark:text-blue-300",
};

export const CORRECTION_HELPER_TEXT: Record<
  string,
  { title: string; desc: string; variant: CorrectionVariant }
> = {
  SICK: {
    title: "Sick Leave",
    desc: "A supporting document is required. An approved sick correction does not create workday debt.",
    variant: "violet",
  },
  PERMISSION: {
    title: "Personal Leave",
    desc: "This correction still requires a replacement workday.",
    variant: "amber",
  },
  DISPENSATION: {
    title: "Official Dispensation",
    desc: "Requires an official support document and does not affect workday balance.",
    variant: "emerald",
  },
  LEAVE: {
    title: "Annual Leave",
    desc: "Uses annual leave balance and does not create workday debt.",
    variant: "rose",
  },
  ON_TIME: {
    title: "On Time",
    desc: "Corrects your attendance to present on time. Working hours match scheduled work duration.",
    variant: "blue",
  },
  LATE: {
    title: "Late",
    desc: "Corrects your attendance to late. Check-out time automatically adjusts to fulfill scheduled work duration.",
    variant: "amber",
  },
  WFH: {
    title: "Work From Home",
    desc: "Corrects your attendance to WFH. Requires WFH Work Plan, WFH Work Report, and working hours.",
    variant: "blue",
  },
};
