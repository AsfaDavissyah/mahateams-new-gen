"use client";

import { useMemo, useState, useTransition } from "react";
import { Building2, Edit, Search, UserCog, UserPlus, Loader2, ArrowUpDown, RefreshCw, KeyRound, X } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createUserAction, updateUserAction, resetUserPinAction } from "./actions";
import { getMood } from "@/lib/moods";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AttendanceDetailDialog, type DetailRecord } from "@/app/(dashboard)/laporan-presensi/attendance-detail-dialog";

type UserWithRelations = {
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

const accountStatusLabel: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

const accountStatusColor: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  INACTIVE: "bg-amber-100 text-amber-800",
  ARCHIVED: "bg-zinc-200 text-zinc-700",
};

function formatInputDate(date: Date | null | undefined) {
  if (!date) return "";
  const d = new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function workDayBalanceText(balance: number) {
  if (balance < 0) return `${Math.abs(balance)} day debt`;
  if (balance > 0) return `${balance} day surplus`;
  return "Settled";
}

function workDayBalanceClass(balance: number) {
  if (balance < 0) return "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/20 dark:text-red-300";
  if (balance > 0) return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300";
  return "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-300";
}

function getInternDaysRemaining(endDate: Date | string): number {
  const today = new Date();
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(endDate);
  const endUTC = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.round((endUTC - todayUTC) / (1000 * 60 * 60 * 24));
}

export function RolesClient({
  currentUser,
  users,
  studios,
  mentors,
  initialSearch = "",
}: {
  currentUser: { id: string; role: string; defaultStudioId: string | null };
  users: UserWithRelations[];
  studios: Array<{ id: string; name: string }>;
  mentors: Array<{ id: string; name: string }>;
  initialSearch?: string;
}) {
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const canShowActions = isSuperAdmin || currentUser.role === "ADMIN";

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithRelations | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewUser, setViewUser] = useState<UserWithRelations | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const handleOpenView = (user: UserWithRelations) => {
    setViewUser(user);
    setViewOpen(true);
  };

  const [addMemberStatus, setAddMemberStatus] = useState("TEAM");
  const [editMemberStatus, setEditMemberStatus] = useState("TEAM");
  const [editAccountStatus, setEditAccountStatus] = useState("ACTIVE");
  const [editAnnualLeave, setEditAnnualLeave] = useState(12);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [resetPinLoading, setResetPinLoading] = useState(false);

  async function handleResetPin() {
    if (!selectedUser) return;
    if (!confirm(`Reset PIN Keamanan ${selectedUser.name} ke default (000000)?`)) return;

    setResetPinLoading(true);
    try {
      const res = await resetUserPinAction(selectedUser.id);
      if (res.success) {
        toast.success(`PIN Keamanan ${selectedUser.name} berhasil di-reset ke 000000.`);
      } else {
        toast.error(res.error || "Gagal mereset PIN.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mereset PIN.");
    } finally {
      setResetPinLoading(false);
    }
  }
  const [studioFilter, setStudioFilter] = useState("ALL");
  const [memberTypeFilter, setMemberTypeFilter] = useState<
    "ALL" | "TEAM" | "INTERN"
  >("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ACTIVE" | "INACTIVE" | "ARCHIVED" | "ENDING_SOON"
  >("ACTIVE");

  const endingSoonCount = useMemo(() => {
    return users.filter((u) => {
      if (u.memberStatus !== "INTERN" || !u.internProfile || u.accountStatus !== "ACTIVE") return false;
      const diff = getInternDaysRemaining(u.internProfile.endDate);
      return diff <= 7;
    }).length;
  }, [users]);

  const [addMentorId, setAddMentorId] = useState("");
  const [editMentorId, setEditMentorId] = useState("");

  const [sortField, setSortField] = useState<string>("name");
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState("");

  const handleOpenEdit = (user: UserWithRelations) => {
    setSelectedUser(user);
    setEditMemberStatus(user.memberStatus);
    setEditAccountStatus(user.accountStatus);
    setEditMentorId(user.internProfile?.mentorId ?? "");
    setEditAnnualLeave(user.annualLeaveBalance);
    setErrorMsg("");
    setEditOpen(true);
  };

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = users.filter((user) => {
      const matchesStatus =
        statusFilter === "ENDING_SOON"
          ? user.memberStatus === "INTERN" &&
            user.accountStatus === "ACTIVE" &&
            Boolean(user.internProfile && getInternDaysRemaining(user.internProfile.endDate) <= 7)
          : user.accountStatus === statusFilter;
      const activePlacement = user.placements?.[0];
      const currentStudioId = activePlacement ? activePlacement.studioId : user.defaultStudioId;
      const matchesStudio = isSuperAdmin
        ? (studioFilter === "ALL" || currentStudioId === studioFilter)
        : (currentStudioId === currentUser.defaultStudioId);
      const matchesMemberType =
        memberTypeFilter === "ALL" || user.memberStatus === memberTypeFilter;
      const matchesQuery =
        !query ||
        user.name.toLowerCase().includes(query);

      return (
        matchesStatus && matchesStudio && matchesMemberType && matchesQuery
      );
    });

    return [...filtered].sort((a, b) => {
      let aVal: string | number = "";
      let bVal: string | number = "";

      if (sortField === "name") {
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
      } else if (sortField === "email") {
        aVal = a.email.toLowerCase();
        bVal = b.email.toLowerCase();
      } else if (sortField === "studio") {
        aVal = (a.defaultStudio?.name ?? "").toLowerCase();
        bVal = (b.defaultStudio?.name ?? "").toLowerCase();
      } else if (sortField === "memberStatus") {
        aVal = a.memberStatus;
        bVal = b.memberStatus;
      } else if (sortField === "workDayBalance") {
        aVal = a.workDayBalance;
        bVal = b.workDayBalance;
      } else if (sortField === "accountStatus") {
        aVal = a.accountStatus;
        bVal = b.accountStatus;
      } else if (sortField === "role") {
        aVal = a.role;
        bVal = b.role;
      }

      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [
    isSuperAdmin,
    memberTypeFilter,
    searchQuery,
    statusFilter,
    studioFilter,
    users,
    currentUser.defaultStudioId,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    return filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize);
  }, [filteredUsers, page, totalPages]);

  const totalTeam = useMemo(() => filteredUsers.filter(u => u.memberStatus === "TEAM").length, [filteredUsers]);
  const totalIntern = useMemo(() => filteredUsers.filter(u => u.memberStatus === "INTERN").length, [filteredUsers]);

  const handleAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const form = e.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const res = await createUserAction(formData);
      if (!res.success) {
        setErrorMsg(res.error || "Failed to create user.");
      } else {
        setAddOpen(false);
        form.reset();
        setAddMemberStatus("TEAM");
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const form = e.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const res = await updateUserAction(formData);
      if (!res.success) {
        setErrorMsg(res.error || "Failed to update user.");
      } else {
        setEditOpen(false);
      }
    });
  };

  const detailRecordForDialog = useMemo<DetailRecord | null>(() => {
    if (!viewUser) return null;

    const allAttendance = viewUser.attendanceRecords ?? [];
    const latestAttendance = allAttendance[0];

    const formatDateString = (d: Date | string | null | undefined) => {
      if (!d) return null;
      if (d instanceof Date) return d.toISOString();
      return String(d);
    };

    const formatDateOnlyString = (d: Date | string | null | undefined) => {
      if (!d) return new Date().toISOString().split("T")[0];
      if (d instanceof Date) return d.toISOString().split("T")[0];
      return String(d).split("T")[0];
    };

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
      ownerStudio: {
        name: viewUser.defaultStudio?.name || "Main Studio",
      },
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
  }, [viewUser, mentors]);

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800">
          <CardHeader className="p-4 text-center">
            <CardDescription className="font-medium text-zinc-500 dark:text-zinc-400">
              Total Team
            </CardDescription>
            <CardTitle className="mt-1 text-4xl font-bold text-blue-700 dark:text-blue-400">
              {totalTeam}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800">
          <CardHeader className="p-4 text-center">
            <CardDescription className="font-medium text-zinc-500 dark:text-zinc-400">
              Total Intern
            </CardDescription>
            <CardTitle className="mt-1 text-4xl font-bold text-amber-600 dark:text-amber-400">
              {totalIntern}
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
                <UserCog className="size-5 text-blue-700 dark:text-blue-400" />
                Studio Users
              </CardTitle>
              <CardDescription className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                {isSuperAdmin
                  ? "Super Admin has full access to create, edit, and manage member accounts."
                  : "Admin can only view members in their assigned studio."}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3">
            {isSuperAdmin ? (
              <>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mr-1">
                  <Building2 className="size-3.5" aria-hidden="true" />
                  Studio
                </div>
                <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-0.5 shadow-sm">
                  <Button
                    type="button"
                    size="sm"
                    variant={studioFilter === "ALL" ? "default" : "ghost"}
                    className="h-7 px-3 text-xs"
                    onClick={() => {
                      setStudioFilter("ALL");
                      setPage(1);
                    }}
                  >
                    All
                  </Button>
                  {studios.map((studio) => (
                    <Button
                      key={studio.id}
                      type="button"
                      size="sm"
                      variant={studioFilter === studio.id ? "default" : "ghost"}
                      className="h-7 px-3 text-xs"
                      onClick={() => {
                        setStudioFilter(studio.id);
                        setPage(1);
                      }}
                    >
                      {studio.name}
                    </Button>
                  ))}
                </div>
                <div className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 mr-2 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-md">
                  <Building2 className="size-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  Studio: {studios.find((s) => s.id === currentUser.defaultStudioId)?.name ?? "My Studio"}
                </div>
                <div className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />
              </>
            )}

            <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-0.5 shadow-sm">
              {(["ALL", "TEAM", "INTERN"] as const).map((type) => (
                <Button
                  key={type}
                  type="button"
                  size="sm"
                  variant={memberTypeFilter === type ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => {
                    setMemberTypeFilter(type);
                    setPage(1);
                  }}
                >
                  {type === "ALL" ? "All" : type === "TEAM" ? "Team" : "Intern"}
                </Button>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-2">
              {(isSuperAdmin || currentUser.role === "ADMIN") && (
                <Button
                  size="sm"
                  onClick={() => {
                    setErrorMsg("");
                    setAddOpen(true);
                  }}
                >
                  <UserPlus aria-hidden="true" className="size-3.5" />
                  Add Member
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search full name..."
                className="pl-9 pr-8"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5 shadow-sm flex-wrap">
              <Button
                type="button"
                size="sm"
                variant={statusFilter === "ACTIVE" ? "default" : "ghost"}
                className="h-7 px-3 text-xs"
                onClick={() => {
                  setStatusFilter("ACTIVE");
                  setPage(1);
                }}
              >
                Active
              </Button>
              <Button
                type="button"
                size="sm"
                variant={statusFilter === "ENDING_SOON" ? "default" : "ghost"}
                className={cn(
                  "h-7 px-2.5 text-xs flex items-center gap-1.5",
                  statusFilter === "ENDING_SOON" ? "" : endingSoonCount > 0 ? "text-indigo-700 dark:text-indigo-300 font-semibold" : ""
                )}
                onClick={() => {
                  setStatusFilter("ENDING_SOON");
                  setPage(1);
                }}
              >
                <span>Ending Soon</span>
                {endingSoonCount > 0 && (
                  <span className={cn(
                    "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
                    statusFilter === "ENDING_SOON" ? "bg-white/20 text-white" : "bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200"
                  )}>
                    {endingSoonCount}
                  </span>
                )}
              </Button>
              {(["INACTIVE", "ARCHIVED"] as const).map((status) => (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={statusFilter === status ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => {
                    setStatusFilter(status);
                    setPage(1);
                  }}
                >
                  {accountStatusLabel[status]}
                </Button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort("name")}>
                    <div className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100">
                      Name / Username
                      <ArrowUpDown className={`size-3.5 ${sortField === "name" ? "text-blue-600 dark:text-blue-400" : "text-zinc-400"}`} />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort("memberStatus")}>
                    <div className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100">
                      Member Type
                      <ArrowUpDown className={`size-3.5 ${sortField === "memberStatus" ? "text-blue-600 dark:text-blue-400" : "text-zinc-400"}`} />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort("workDayBalance")}>
                    <div className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100">
                      Workday Balance
                      <ArrowUpDown className={`size-3.5 ${sortField === "workDayBalance" ? "text-blue-600 dark:text-blue-400" : "text-zinc-400"}`} />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort("accountStatus")}>
                    <div className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100">
                      Account Status
                      <ArrowUpDown className={`size-3.5 ${sortField === "accountStatus" ? "text-blue-600 dark:text-blue-400" : "text-zinc-400"}`} />
                    </div>
                  </TableHead>
                  {canShowActions && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canShowActions ? 5 : 4}
                      className="h-24 text-center text-sm text-zinc-500"
                    >
                      No members match this search or status.
                    </TableCell>
                  </TableRow>
                ) : paginatedUsers.map((user) => {
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className={`size-8 rounded-full flex items-center justify-center text-lg shrink-0 border select-none ${getMood(user.currentMood).bgColor} ${getMood(user.currentMood).borderColor}`} title={getMood(user.currentMood).label}>
                            {getMood(user.currentMood).emoji}
                          </div>
                          <div>
                            <div
                              onClick={() => handleOpenView(user)}
                              className="text-zinc-900 dark:text-zinc-100 hover:font-semibold transition-all cursor-pointer"
                            >
                              {user.name}
                            </div>
                            <div
                              onClick={() => handleOpenView(user)}
                              className="text-xs text-zinc-500 dark:text-zinc-400 font-mono hover:font-semibold transition-all cursor-pointer"
                            >
                              @{user.username || "not_set"}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 items-start">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="secondary">{user.memberStatus}</Badge>
                            {user.memberStatus === "INTERN" && user.accountStatus === "ACTIVE" && user.internProfile && (() => {
                              const diff = getInternDaysRemaining(user.internProfile.endDate);
                              if (diff < -3) {
                                return (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border-rose-300 dark:border-rose-700 animate-pulse">
                                    Overdue ({Math.abs(diff)}d past)
                                  </Badge>
                                );
                              }
                              if (diff < 0) {
                                return (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse">
                                    Grace Period ({Math.min(3, Math.abs(diff))}/3)
                                  </Badge>
                                );
                              }
                              if (diff === 0) {
                                return (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                                    Ends Today
                                  </Badge>
                                );
                              }
                              if (diff <= 7) {
                                return (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800">
                                    {diff}d left
                                  </Badge>
                                );
                              }
                              return null;
                            })()}
                          </div>
                          {user.memberStatus === "INTERN" && user.internProfile && (
                            <span className="text-[10px] text-zinc-500">
                              {user.internProfile.program} - {user.internProfile.institution}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={workDayBalanceClass(user.workDayBalance)}>
                          {workDayBalanceText(user.workDayBalance)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={accountStatusColor[user.accountStatus]}>
                          {accountStatusLabel[user.accountStatus]}
                        </Badge>
                      </TableCell>
                      {canShowActions && (
                        <TableCell className="text-right">
                          {(isSuperAdmin || (currentUser.role === "ADMIN" && user.role === "MEMBER")) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEdit(user)}
                              className="h-8 px-2 text-xs"
                            >
                              <Edit className="size-3" aria-hidden="true" />
                              Edit
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          {filteredUsers.length > pageSize && (
            <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredUsers.length)} of {filteredUsers.length} users
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((prev) => Math.max(1, prev - 1))}>
                  Previous
                </Button>
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Page {page} / {totalPages}
                </span>
                <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Member Baru</DialogTitle>
            <DialogDescription>
              Buat akun baru untuk karyawan atau mahasiswa magang (Intern).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSubmit} className="grid gap-3 py-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Full Name *</label>
                <Input name="name" placeholder="Full name" required />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Username</label>
                <Input name="username" placeholder="username" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Email *</label>
                <Input name="email" type="email" placeholder="email@domain.com" required />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Password *</label>
                <Input name="password" type="password" placeholder="Min. 6 karakter" required minLength={6} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Birth Date</label>
                <Input name="birthDate" type="date" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Role *</label>
                <select
                  name="role"
                  className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none disabled:opacity-80"
                  defaultValue="MEMBER"
                  disabled={!isSuperAdmin}
                >
                  <option value="MEMBER">Member</option>
                  {isSuperAdmin && <option value="ADMIN">Admin</option>}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Member Type *</label>
                <select
                  name="memberStatus"
                  className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                  value={addMemberStatus}
                  onChange={(e) => setAddMemberStatus(e.target.value)}
                >
                  <option value="TEAM">Team</option>
                  <option value="INTERN">Intern</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Default Studio</label>
                <select
                  name="defaultStudioId"
                  required
                  className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                  defaultValue=""
                >
                  <option value="">Select studio</option>
                  {studios.map((st) => (
                    <option key={st.id} value={st.id}>{st.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {addMemberStatus === "TEAM" && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Annual Leave Balance</label>
                <Input
                  name="annualLeaveBalance"
                  type="number"
                  defaultValue={12}
                  min={0}
                  placeholder="Default 12 days"
                />
                <p className="text-[10px] text-zinc-500">Default annual leave quota for team member.</p>
              </div>
            )}

            {addMemberStatus === "INTERN" && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Placement Studio Awal</label>
                <select
                  name="placementStudioId"
                  className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                  defaultValue=""
                >
                  <option value="">No placement</option>
                  {studios.map((st) => (
                    <option key={st.id} value={st.id}>{st.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Admin Notes</label>
              <Textarea
                name="notes"
                placeholder="Add special notes for this member (e.g. sick mid-work, compensation time dispensations, etc.)"
                className="min-h-[80px]"
              />
            </div>

            {addMemberStatus === "INTERN" && (
              <div className="rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3 grid gap-2.5 mt-1">
                <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Intern Profile</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Program *</label>
                    <select name="program" className="h-8 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2 text-xs outline-none" defaultValue="MAGANG">
                      <option value="MAGANG">Magang</option>
                      <option value="PKL">PKL</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-zinc-500">Institusi *</label>
                    <Input name="institution" placeholder="School/university name" className="h-8 text-xs" required={addMemberStatus === "INTERN"} />
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-zinc-500">Start Date *</label>
                    <Input name="startDate" type="date" className="h-8 text-xs" required={addMemberStatus === "INTERN"} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-zinc-500">End Date *</label>
                    <Input name="endDate" type="date" className="h-8 text-xs" required={addMemberStatus === "INTERN"} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Mentor</label>
                  <input type="hidden" name="mentorId" value={addMentorId} />
                  <Combobox
                    options={[
                      { value: "", label: "No mentor assigned" },
                      ...mentors.map((m) => ({ value: m.id, label: m.name })),
                    ]}
                    value={addMentorId}
                    onChange={setAddMentorId}
                    placeholder="Select mentor"
                    searchPlaceholder="Search mentor..."
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2 mt-1">{errorMsg}</p>
            )}

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} className="flex items-center gap-1.5">
                {isPending && <Loader2 className="size-4 animate-spin" />}
                {isPending ? "Saving..." : "Save Member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Member Information</DialogTitle>
            <DialogDescription>
              Update profile details, studio assignment, or account status.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <form onSubmit={handleEditSubmit} className="grid gap-3 py-2">
              <input type="hidden" name="userId" value={selectedUser.id} />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Full Name *</label>
                  <Input name="name" defaultValue={selectedUser.name} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Username</label>
                  <Input name="username" defaultValue={selectedUser.username || ""} placeholder="username" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Email *</label>
                  <Input name="email" type="email" defaultValue={selectedUser.email} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Birth Date</label>
                  <Input name="birthDate" type="date" defaultValue={formatInputDate(selectedUser.birthDate)} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Role *</label>
                  <select
                    name="role"
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none disabled:opacity-80"
                    defaultValue={selectedUser.role}
                    disabled={!isSuperAdmin}
                  >
                    <option value="MEMBER">Member</option>
                    {isSuperAdmin && <option value="ADMIN">Admin</option>}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">
                    Account Status Approval *
                  </label>
                  <select
                    name="accountStatus"
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                    value={editAccountStatus}
                    onChange={(event) =>
                      setEditAccountStatus(event.target.value)
                    }
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
              </div>

              {editAccountStatus !== selectedUser.accountStatus ? (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Perubahan status ini akan dicatat sebagai persetujuan Super
                  Admin di audit log.
                </p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Member Type *</label>
                  <select
                    name="memberStatus"
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                    value={editMemberStatus}
                    onChange={(e) => setEditMemberStatus(e.target.value)}
                  >
                    <option value="TEAM">Team</option>
                    <option value="INTERN">Intern</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Default Studio</label>
                  <select
                    name="defaultStudioId"
                    required
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                    defaultValue={selectedUser.defaultStudioId ?? ""}
                  >
                    <option value="">Select studio</option>
                    {studios.map((st) => (
                      <option key={st.id} value={st.id}>{st.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Default Picket Day</label>
                  <select
                    name="picketDay"
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                    defaultValue={selectedUser.picketDay ?? ""}
                  >
                    <option value="">No picket</option>
                    <option value="SENIN">Monday</option>
                    <option value="SELASA">Tuesday</option>
                    <option value="RABU">Wednesday</option>
                    <option value="KAMIS">Thursday</option>
                    <option value="JUMAT">Friday</option>
                    <option value="SABTU">Saturday</option>
                    <option value="MINGGU">Sunday</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Workday Balance</label>
                  <Input
                    name="workDayBalance"
                    type="number"
                    defaultValue={selectedUser.workDayBalance}
                    disabled={!isSuperAdmin}
                  />
                  <p className="text-[10px] text-zinc-500">Negative means replacement-day debt, positive means surplus.</p>
                </div>
                {editMemberStatus === "TEAM" && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold">Annual Leave Balance</label>
                    <div className="flex gap-2">
                      <Input
                        name="annualLeaveBalance"
                        type="number"
                        value={editAnnualLeave}
                        onChange={(e) => setEditAnnualLeave(Number(e.target.value))}
                        disabled={!isSuperAdmin}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditAnnualLeave(12)}
                        disabled={!isSuperAdmin}
                        className="h-9 px-3 shrink-0"
                      >
                        Reset
                      </Button>
                    </div>
                    <p className="text-[10px] text-zinc-500">Current annual leave balance. Default is 12 days.</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Admin Notes</label>
                <Textarea
                  name="notes"
                  defaultValue={selectedUser.notes || ""}
                  placeholder="Add special notes for this member (e.g. sick mid-work, compensation time dispensations, etc.)"
                  className="min-h-[80px]"
                />
              </div>

              {editMemberStatus === "INTERN" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Active Placement Studio</label>
                  <select
                    name="placementStudioId"
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                    defaultValue={selectedUser.placements[0]?.studioId ?? ""}
                  >
                    <option value="">No active placement</option>
                    {studios.map((st) => (
                      <option key={st.id} value={st.id}>{st.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {editMemberStatus === "INTERN" && (
                <div className="rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3 grid gap-2.5 mt-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Intern Profile</div>
                    {selectedUser.internProfile && (() => {
                      if (selectedUser.accountStatus !== "ACTIVE") {
                        return (
                          <div className="px-2 py-0.5 rounded text-[10px] font-semibold border bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700">
                            Inactive Account ({selectedUser.accountStatus === "ARCHIVED" ? "Archived" : "Deactivated"})
                          </div>
                        );
                      }
                      const diff = getInternDaysRemaining(selectedUser.internProfile.endDate);
                      return (
                        <div className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1",
                          diff < -3
                            ? "bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-700 animate-pulse"
                            : diff < 0
                            ? "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse"
                            : diff === 0
                            ? "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                            : diff <= 7
                            ? "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                        )}>
                          <span>
                            {diff < -3
                              ? `Overdue (${Math.abs(diff)} Days Past)`
                              : diff < 0
                              ? `Grace Period (Day ${Math.min(3, Math.abs(diff))}/3)`
                              : diff === 0
                              ? "Ends Today"
                              : `${diff} Days Left`}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Program *</label>
                      <select
                        name="program"
                        className="h-8 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2 text-xs outline-none"
                        defaultValue={selectedUser.internProfile?.program ?? "MAGANG"}
                      >
                        <option value="MAGANG">Magang</option>
                        <option value="PKL">PKL</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-semibold text-zinc-500">Institusi *</label>
                      <Input
                        name="institution"
                        defaultValue={selectedUser.internProfile?.institution ?? ""}
                        placeholder="School/university name"
                        className="h-8 text-xs"
                        required={editMemberStatus === "INTERN"}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-semibold text-zinc-500">Start Date *</label>
                      <Input
                        name="startDate"
                        type="date"
                        defaultValue={formatInputDate(selectedUser.internProfile?.startDate)}
                        className="h-8 text-xs"
                        required={editMemberStatus === "INTERN"}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-semibold text-zinc-500">End Date *</label>
                      <Input
                        name="endDate"
                        type="date"
                        defaultValue={formatInputDate(selectedUser.internProfile?.endDate)}
                        className="h-8 text-xs"
                        required={editMemberStatus === "INTERN"}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Mentor</label>
                    <input type="hidden" name="mentorId" value={editMentorId} />
                    <Combobox
                      options={[
                        { value: "", label: "No mentor assigned" },
                        ...mentors.map((m) => ({ value: m.id, label: m.name })),
                      ]}
                      value={editMentorId}
                      onChange={setEditMentorId}
                      placeholder="Select mentor"
                      searchPlaceholder="Search mentor..."
                    />
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 flex items-center justify-between gap-2 mt-2">
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <KeyRound className="size-3.5 text-amber-600 dark:text-amber-400" /> Reset PIN Keamanan QR
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Reset PIN anggota ini kembali ke PIN default <strong className="font-semibold text-zinc-700 dark:text-zinc-300">000000</strong> jika anggota lupa PIN.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetPin}
                  disabled={resetPinLoading || isPending || selectedUser.role === "SUPER_ADMIN"}
                  className="text-xs shrink-0 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50"
                >
                  {resetPinLoading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5 mr-1" />}
                  Reset PIN (000000)
                </Button>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2 mt-1">{errorMsg}</p>
              )}

              <DialogFooter className="mt-4">
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)} disabled={isPending}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending} className="flex items-center gap-1.5">
                  {isPending && <Loader2 className="size-4 animate-spin" />}
                  {isPending
                    ? "Saving..."
                    : editAccountStatus !== selectedUser.accountStatus
                      ? "Approve & Save"
                      : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AttendanceDetailDialog
        record={detailRecordForDialog}
        open={viewOpen}
        onOpenChange={setViewOpen}
        statusColor={{
          PRESENT: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
          LATE: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
          ABSENT: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
          WFH: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
          SICK: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
          PERMISSION: "bg-amber-400/15 text-amber-700 dark:text-amber-300 border-amber-400/30",
          LEAVE: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
          ALPHA: "bg-red-600/15 text-red-700 dark:text-red-300 border-red-600/30",
        }}
        statusLabel={{
          PRESENT: "On Time",
          LATE: "Late",
          ABSENT: "Absent",
          WFH: "WFH Approved",
          SICK: "Sick",
          PERMISSION: "Permission",
          LEAVE: "Leave",
          ALPHA: "Alpha",
        }}
      />
    </div>
  );
}
