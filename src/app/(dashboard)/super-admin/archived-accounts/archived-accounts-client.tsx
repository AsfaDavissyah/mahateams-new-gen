"use client";

import React, { useMemo, useState, useTransition } from "react";
import {
  RotateCcw,
  Search,
  UserMinus,
  X,
  Calendar as CalendarIcon,
  GraduationCap,
  UserCheck,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { format, parseISO, isValid, startOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { restoreAccountAction, type RestoreAccountOptions } from "./actions";
import { ROLE_LABEL } from "@/lib/roles";

import { AccountStatus, MemberStatus, UserRole } from "@/generated/prisma/client";

export type ArchivedUser = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: UserRole;
  memberStatus: MemberStatus;
  accountStatus: AccountStatus;
  defaultStudio: { name: string } | null;
  internProfile?: {
    program: string;
    institution: string;
    endDate: Date;
  } | null;
  updatedAt: Date;
};

type Props = {
  initialUsers: ArchivedUser[];
};

const memberStatusLabel: Record<string, string> = {
  TEAM: "Staff / Team",
  INTERN: "Intern",
};

function getFutureDateKey(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0];
}

export function ArchivedAccountsClient({ initialUsers }: Props) {
  const [users, setUsers] = useState<ArchivedUser[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "INACTIVE" | "ARCHIVED">("ALL");
  const [isPending, startTransition] = useTransition();

  // Smart Intern Reactivate Modal State
  const [internModalOpen, setInternModalOpen] = useState(false);
  const [selectedIntern, setSelectedIntern] = useState<ArchivedUser | null>(null);
  const [reactivateMode, setReactivateMode] = useState<"EXTEND" | "PROMOTE">("EXTEND");
  const [newEndDate, setNewEndDate] = useState<string>(getFutureDateKey(1));
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => parseISO(getFutureDateKey(1)));
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const inactiveCount = useMemo(() => users.filter((u) => u.accountStatus === "INACTIVE").length, [users]);
  const archivedCount = useMemo(() => users.filter((u) => u.accountStatus === "ARCHIVED").length, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return users.filter((u) => {
      const matchesSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.username && u.username.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "ALL" || u.accountStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchQuery, statusFilter, users]);

  function formatDate(dVal: Date | string | null) {
    if (!dVal) return "-";
    const d = new Date(dVal);
    return new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(d);
  }

  function formatSimpleDate(dVal: Date | string | null) {
    if (!dVal) return "-";
    const d = new Date(dVal);
    return new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(d);
  }

  const handleRestoreClick = (u: ArchivedUser) => {
    if (u.memberStatus === "INTERN" && u.internProfile) {
      setSelectedIntern(u);
      setReactivateMode("EXTEND");
      const defaultDate = getFutureDateKey(1);
      setNewEndDate(defaultDate);
      setCalendarMonth(parseISO(defaultDate));
      setModalError(null);
      setInternModalOpen(true);
      return;
    }

    if (!confirm(`Are you sure you want to restore account ${u.name} back to active status?`)) {
      return;
    }

    startTransition(async () => {
      try {
        const res = await restoreAccountAction(u.id, { actionType: "DIRECT" });
        if (res.success) {
          setUsers((prev) => prev.filter((user) => user.id !== u.id));
        }
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to restore account.");
      }
    });
  };

  const handleConfirmInternRestore = () => {
    if (!selectedIntern) return;
    setModalError(null);

    if (reactivateMode === "EXTEND") {
      if (!newEndDate) {
        setModalError("Please specify a new internship end date.");
        return;
      }
      const todayStr = new Date().toISOString().split("T")[0];
      if (newEndDate <= todayStr) {
        setModalError("The new internship end date must be in the future.");
        return;
      }
    }

    startTransition(async () => {
      try {
        const options: RestoreAccountOptions =
          reactivateMode === "EXTEND"
            ? { actionType: "EXTEND_INTERNSHIP", newEndDate }
            : { actionType: "PROMOTE_TO_TEAM" };

        const res = await restoreAccountAction(selectedIntern.id, options);
        if (res.success) {
          setUsers((prev) => prev.filter((user) => user.id !== selectedIntern.id));
          setInternModalOpen(false);
          setSelectedIntern(null);
        }
      } catch (err: unknown) {
        setModalError(err instanceof Error ? err.message : "Failed to reactivate account.");
      }
    });
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 self-start">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              statusFilter === "ALL"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            All ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("INACTIVE")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
              statusFilter === "INACTIVE"
                ? "bg-white dark:bg-zinc-800 text-amber-700 dark:text-amber-300 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            <span>Inactive</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
              {inactiveCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("ARCHIVED")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
              statusFilter === "ARCHIVED"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            <span>Archived</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold">
              {archivedCount}
            </span>
          </button>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, or username..."
            className="pl-9 pr-8"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <UserMinus className="size-5 text-zinc-500" />
            Inactive & Archived Accounts List
          </CardTitle>
          <CardDescription>
            Displaying all deactivated, completed intern, and archived accounts. These accounts cannot log in unless restored.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member Name</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Account Status</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Member Status</TableHead>
                  <TableHead>Home Studio</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-zinc-500 text-sm">
                      No matching inactive or archived accounts found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">{u.name}</span>
                          <span className="text-[10px] text-zinc-500">{u.email}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{u.username || "-"}</TableCell>
                      <TableCell>
                        {u.accountStatus === "INACTIVE" ? (
                          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                            Inactive
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700">
                            Archived
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium">
                          {ROLE_LABEL[u.role as keyof typeof ROLE_LABEL] || u.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-xs font-medium">{memberStatusLabel[u.memberStatus] || u.memberStatus}</span>
                          {u.memberStatus === "INTERN" && u.internProfile && (
                            <span className="text-[10px] text-zinc-500">
                              {u.internProfile.program} - {u.internProfile.institution}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-zinc-700 dark:text-zinc-300">
                        {u.defaultStudio?.name || "-"}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-zinc-500">
                        {formatDate(u.updatedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleRestoreClick(u)}
                          className="text-[10px] h-7 px-2 border-zinc-200 dark:border-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:text-emerald-600 shadow-none"
                        >
                          <RotateCcw className="size-3 mr-1" />
                          Restore Account
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Smart Reactivate Intern Modal Dialog */}
      <Dialog open={internModalOpen} onOpenChange={setInternModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base text-zinc-900 dark:text-zinc-50">
              <GraduationCap className="size-5 text-indigo-600 dark:text-indigo-400" />
              <span>Reactivate Intern Account</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
              This intern account was previously inactivated because their internship period completed. Select how to reactivate this account to prevent automated deactivation tomorrow.
            </DialogDescription>
          </DialogHeader>

          {selectedIntern && (
            <div className="space-y-4 py-2">
              {/* Account summary card */}
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">{selectedIntern.name}</span>
                  <Badge variant="outline" className="text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                    {selectedIntern.accountStatus}
                  </Badge>
                </div>
                <div className="text-[11px] text-zinc-500 space-y-0.5">
                  <p>{selectedIntern.email} {selectedIntern.defaultStudio?.name ? `• Studio ${selectedIntern.defaultStudio.name}` : ""}</p>
                  {selectedIntern.internProfile && (
                    <p className="text-zinc-700 dark:text-zinc-300 font-medium">
                      {selectedIntern.internProfile.program} ({selectedIntern.internProfile.institution})
                      {" • "}
                      Ended on: <span className="text-rose-600 dark:text-rose-400 font-semibold">{formatSimpleDate(selectedIntern.internProfile.endDate)}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Action Selection Tabs / Cards */}
              <div className="grid grid-cols-2 gap-2">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setReactivateMode("EXTEND")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setReactivateMode("EXTEND");
                    }
                  }}
                  className={`p-3 rounded-lg border text-left transition-all flex flex-col justify-between gap-1.5 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    reactivateMode === "EXTEND"
                      ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-500"
                      : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <CalendarIcon className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Extend Period</span>
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-tight">
                    Set a new internship end date in the future.
                  </p>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setReactivateMode("PROMOTE")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setReactivateMode("PROMOTE");
                    }
                  }}
                  className={`p-3 rounded-lg border text-left transition-all flex flex-col justify-between gap-1.5 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    reactivateMode === "PROMOTE"
                      ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500"
                      : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <UserCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Promote to Team</span>
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-tight">
                    Convert account to permanent Staff / Team.
                  </p>
                </div>
              </div>

              {/* Mode-specific configurations */}
              {reactivateMode === "EXTEND" ? (
                <div className="space-y-3 pt-1">
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      New Internship End Date <span className="text-rose-500">*</span>
                    </Label>
                    <Popover
                      open={datePopoverOpen}
                      onOpenChange={(open) => {
                        setDatePopoverOpen(open);
                        if (open && newEndDate && isValid(parseISO(newEndDate))) {
                          setCalendarMonth(parseISO(newEndDate));
                        }
                      }}
                    >
                      <PopoverTrigger
                        nativeButton={false}
                        render={
                          <div
                            role="button"
                            tabIndex={0}
                            className={cn(
                              "flex h-9 w-full items-center justify-between rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-1 text-xs shadow-xs transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-950 dark:focus-visible:ring-zinc-300 cursor-pointer select-none",
                              !newEndDate && "text-zinc-500 dark:text-zinc-400"
                            )}
                          />
                        }
                      >
                        <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                          {newEndDate && isValid(parseISO(newEndDate))
                            ? format(parseISO(newEndDate), "PPP")
                            : "Pick a new end date"}
                        </span>
                        <CalendarIcon className="size-4 text-zinc-500 dark:text-zinc-400 shrink-0 ml-2" />
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-auto p-0 z-50">
                        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-1 shadow-md">
                          <Calendar
                            mode="single"
                            month={calendarMonth}
                            onMonthChange={setCalendarMonth}
                            selected={newEndDate && isValid(parseISO(newEndDate)) ? parseISO(newEndDate) : undefined}
                            onSelect={(date) => {
                              if (date) {
                                setNewEndDate(format(date, "yyyy-MM-dd"));
                                setCalendarMonth(date);
                                setDatePopoverOpen(false);
                                setModalError(null);
                              }
                            }}
                            disabled={(date) => startOfDay(date) <= startOfDay(new Date())}
                          />
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Preset Buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold">Quick Presets:</span>
                    {[
                      { label: "+1 Month", months: 1 },
                      { label: "+2 Months", months: 2 },
                      { label: "+3 Months", months: 3 },
                      { label: "+6 Months", months: 6 },
                    ].map((preset) => {
                      const presetDateKey = getFutureDateKey(preset.months);
                      const isSelected = newEndDate === presetDateKey;
                      return (
                        <div
                          key={preset.label}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setNewEndDate(presetDateKey);
                            setCalendarMonth(parseISO(presetDateKey));
                            setModalError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setNewEndDate(presetDateKey);
                              setCalendarMonth(parseISO(presetDateKey));
                              setModalError(null);
                            }
                          }}
                          className={cn(
                            "text-[10px] px-2.5 py-1 rounded-md border font-medium transition-all cursor-pointer select-none outline-none",
                            isSelected
                              ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs"
                              : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                          )}
                        >
                          {preset.label}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-3 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-950 dark:text-emerald-100">
                    <UserCheck className="size-4 text-emerald-600" />
                    <span>Permanent Team Member Conversion</span>
                  </div>
                  <div className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                    The member status will change from <strong>Intern</strong> to <strong>Staff / Team</strong>. This account will no longer have an expiration deadline and will not be tracked for intern deactivation.
                  </div>
                </div>
              )}

              {modalError && (
                <div className="rounded-md border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => {
                setInternModalOpen(false);
                setSelectedIntern(null);
              }}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isPending}
              onClick={handleConfirmInternRestore}
              className={`text-xs font-semibold ${
                reactivateMode === "PROMOTE"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }`}
            >
              {isPending ? "Reactivating..." : reactivateMode === "PROMOTE" ? "Promote & Reactivate" : "Extend & Reactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
