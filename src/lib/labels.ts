// Sumber tunggal label + style badge (F5.1).
// Komponen shared menerima string status — label & warna datang dari sini.
// Warna final (keputusan terkunci): LEAVE=sky · SICK=violet · ALPHA=rose(red) · LATE=orange · WFH=blue.

export const ATTENDANCE_STATUS_LABEL: Record<string, string> = {
  PRESENT: "Present",
  ON_TIME: "On Time",
  LATE: "Late",
  WFH: "WFH",
  PERMISSION: "Permission",
  SICK: "Sick Leave",
  DISPENSATION: "Dispensation",
  LEAVE: "Annual Leave",
  ALPHA: "Alpha",
  HOLIDAY: "Holiday",
  OFF_DAY: "Off Day",
};

export const ATTENDANCE_STATUS_STYLE: Record<string, string> = {
  PRESENT:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  ON_TIME:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  LATE: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
  WFH: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  PERMISSION:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  SICK: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  DISPENSATION:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  LEAVE: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  ALPHA: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  HOLIDAY: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  OFF_DAY: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

/** Alias lama (attendance-report) — deprecated, pakai ATTENDANCE_STATUS_STYLE. */
export const ATTENDANCE_STATUS_COLOR = ATTENDANCE_STATUS_STYLE;

export const REQUEST_TYPE_LABEL: Record<string, string> = {
  PERMISSION: "Permission",
  SICK: "Sick Leave",
  DISPENSATION: "Dispensation",
  LEAVE: "Annual Leave",
  WFH: "WFH Request",
};

export const REQUEST_TYPE_STYLE: Record<string, string> = {
  PERMISSION:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  SICK: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  DISPENSATION:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  LEAVE: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  WFH: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
};

export const REQUEST_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const REQUEST_STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  APPROVED:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  MEMBER: "Member",
};

export const ROLE_STYLE: Record<string, string> = {
  SUPER_ADMIN: "bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900",
  ADMIN: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  MEMBER: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export const WORK_MODE_LABEL: Record<string, string> = {
  WFO: "WFO",
  WFH: "WFH",
};

export const WORK_MODE_STYLE: Record<string, string> = {
  WFO: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  WFH: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
};

/** Label fallback biar status tak dikenal ga render kosong. */
export function labelOf(
  map: Record<string, string>,
  key: string,
  fallback = key
): string {
  return map[key] ?? fallback;
}
