import type { DetailRecord } from "@/app/(dashboard)/laporan-presensi/attendance-detail-dialog";

export type UserWithRelations = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  birthDate: Date | null;
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  memberStatus: "TEAM" | "INTERN";
  accountStatus: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  annualLeaveBalance: number;
  workDayBalance: number;
  defaultStudioId: string | null;
  picketDay: string | null;
  notes: string | null;
  currentMood: string;
  defaultStudio: { name: string } | null;
  placements: Array<{
    id: string;
    studioId: string;
    studio: { name: string };
    startDate: Date;
  }>;
  internProfile?: {
    program: "MAGANG" | "PKL";
    institution: string;
    startDate: Date;
    endDate: Date;
    mentorId: string | null;
  } | null;
  attendanceRecords?: Array<{
    id: string;
    attendanceDate: Date;
    workMode: string;
    status: string;
    checkInAt: Date | null;
    checkOutAt: Date | null;
    lateMinutes: number;
    locationStudio?: { name: string } | null;
    wfhPlan?: string | null;
    wfhReport?: string | null;
  }>;
};

export const accountStatusLabel: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

export const accountStatusColor: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  INACTIVE: "bg-amber-100 text-amber-800",
  ARCHIVED: "bg-zinc-200 text-zinc-700",
};

export function formatInputDate(date: Date | null | undefined) {
  if (!date) return "";
  const d = new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function workDayBalanceText(balance: number) {
  if (balance < 0) return `${Math.abs(balance)} day debt`;
  if (balance > 0) return `${balance} day surplus`;
  return "Settled";
}

export function workDayBalanceClass(balance: number) {
  if (balance < 0) return "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/20 dark:text-red-300";
  if (balance > 0) return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300";
  return "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-300";
}

export function getInternDaysRemaining(endDate: Date | string): number {
  const today = new Date();
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(endDate);
  const endUTC = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.round((endUTC - todayUTC) / (1000 * 60 * 60 * 24));
}

function formatDateString(d: Date | string | null | undefined) {
  if (!d) return null;
  return d instanceof Date ? d.toISOString() : String(d);
}

function formatDateOnlyString(d: Date | string | null | undefined) {
  if (!d) return new Date().toISOString().split("T")[0];
  return (d instanceof Date ? d.toISOString() : String(d)).split("T")[0];
}

export function buildDetailRecordForDialog(
  viewUser: UserWithRelations | null,
  mentors: Array<{ id: string; name: string }>
): DetailRecord | null {
  if (!viewUser) return null;
  const allAttendance = viewUser.attendanceRecords ?? [];
  const latestAttendance = allAttendance[0];

  return {
    id: latestAttendance?.id || `user-${viewUser.id}`,
    attendanceDate: formatDateOnlyString(latestAttendance?.attendanceDate),
    workMode: latestAttendance?.workMode || "WFO",
    status: latestAttendance?.status || "PRESENT",
    checkInAt: formatDateString(latestAttendance?.checkInAt),
    checkOutAt: formatDateString(latestAttendance?.checkOutAt),
    lateMinutes: latestAttendance?.lateMinutes || 0,
    user: {
      id: viewUser.id,
      name: viewUser.name,
      email: viewUser.email,
      role: viewUser.role,
      memberStatus: viewUser.memberStatus,
      defaultStudio: viewUser.defaultStudio,
      workDayBalance: viewUser.workDayBalance,
      annualLeaveBalance: viewUser.annualLeaveBalance,
      notes: viewUser.notes,
      internProfile: viewUser.internProfile
        ? {
            program: viewUser.internProfile.program,
            institution: viewUser.internProfile.institution,
            startDate: formatDateOnlyString(viewUser.internProfile.startDate),
            endDate: formatDateOnlyString(viewUser.internProfile.endDate),
            mentorName: mentors.find((m) => m.id === viewUser.internProfile?.mentorId)?.name,
          }
        : null,
    },
    ownerStudio: { name: viewUser.defaultStudio?.name || "Main Studio" },
    locationStudio: latestAttendance?.locationStudio || null,
    wfhPlan: latestAttendance?.wfhPlan || null,
    wfhReport: latestAttendance?.wfhReport || null,
    recentHistory: allAttendance.map((r) => ({
      id: r.id,
      attendanceDate: formatDateOnlyString(r.attendanceDate),
      workMode: r.workMode,
      status: r.status,
      checkInAt: formatDateString(r.checkInAt),
      checkOutAt: formatDateString(r.checkOutAt),
      lateMinutes: r.lateMinutes,
    })),
  };
}

export function filterAndSortUsers(
  users: UserWithRelations[],
  opts: {
    isSuperAdmin: boolean;
    defaultStudioId: string | null;
    studioFilter: string;
    memberTypeFilter: "ALL" | "TEAM" | "INTERN";
    statusFilter: "ACTIVE" | "INACTIVE" | "ARCHIVED" | "ENDING_SOON";
    searchQuery: string;
    sortField: string;
    sortAsc: boolean;
  }
) {
  const query = opts.searchQuery.trim().toLowerCase();
  const filtered = users.filter((user) => {
    const matchesStatus =
      opts.statusFilter === "ENDING_SOON"
        ? user.memberStatus === "INTERN" &&
          user.accountStatus === "ACTIVE" &&
          Boolean(user.internProfile && getInternDaysRemaining(user.internProfile.endDate) <= 7)
        : user.accountStatus === opts.statusFilter;
    const currentStudioId = user.placements?.[0]?.studioId ?? user.defaultStudioId;
    const matchesStudio = opts.isSuperAdmin
      ? opts.studioFilter === "ALL" || currentStudioId === opts.studioFilter
      : currentStudioId === opts.defaultStudioId;
    const matchesMemberType = opts.memberTypeFilter === "ALL" || user.memberStatus === opts.memberTypeFilter;
    return matchesStatus && matchesStudio && matchesMemberType && (!query || user.name.toLowerCase().includes(query));
  });

  return [...filtered].sort((a, b) => {
    let aVal: string | number = a.name.toLowerCase();
    let bVal: string | number = b.name.toLowerCase();
    if (opts.sortField === "email") { aVal = a.email.toLowerCase(); bVal = b.email.toLowerCase(); }
    else if (opts.sortField === "studio") { aVal = (a.defaultStudio?.name ?? "").toLowerCase(); bVal = (b.defaultStudio?.name ?? "").toLowerCase(); }
    else if (opts.sortField === "memberStatus") { aVal = a.memberStatus; bVal = b.memberStatus; }
    else if (opts.sortField === "workDayBalance") { aVal = a.workDayBalance; bVal = b.workDayBalance; }
    else if (opts.sortField === "accountStatus") { aVal = a.accountStatus; bVal = b.accountStatus; }
    else if (opts.sortField === "role") { aVal = a.role; bVal = b.role; }
    if (aVal < bVal) return opts.sortAsc ? -1 : 1;
    if (aVal > bVal) return opts.sortAsc ? 1 : -1;
    return 0;
  });
}
