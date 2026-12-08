"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Home,
  UsersRound,
  ChevronLeft,
  ChevronRight,
  Search,
  Check,
  ChevronsUpDown,
  Sparkles,
  RotateCcw,
  Building2,
  Calendar as CalendarIcon,
  AlertCircle,
  Clock3,
  CheckCircle2,
  Briefcase,
  Layers,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { cn } from "@/lib/utils";
import {
  dayLabels,
  formatDateKey,
  formatMonthLabel,
  getCalendarDays,
  parseMonthKey,
  dateOnly,
} from "@/lib/calendar";
import {
  fetchScheduleDataAction,
  setWfhScheduleAction,
  resetWfoScheduleAction,
  batchSetScheduleAction,
  resetMonthScheduleAction,
  type ScheduleDataResponse,
  type ScheduleUser,
} from "./actions";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const EVENT_COLORS: Record<string, string> = {
  NATIONAL_HOLIDAY: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200/60 dark:border-rose-900/60",
  COMPANY_LEAVE: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/60 dark:border-amber-900/60",
  REGULAR_OFF_DAY: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200/60 dark:border-zinc-700/60",
  REPLACEMENT_WORKDAY: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-900/60",
  STUDIO_EVENT: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200/60 dark:border-blue-900/60",
};

type Props = {
  initialData: ScheduleDataResponse;
  initialMonthKey: string;
  initialStudioId: string;
  isSuperAdmin: boolean;
  studios: Array<{ id: string; name: string }>;
};

export function SchedulesClient({
  initialData,
  initialMonthKey,
  initialStudioId,
  isSuperAdmin,
  studios,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [selectedMonthKey, setSelectedMonthKey] = useState(initialMonthKey);
  const [selectedStudioId, setSelectedStudioId] = useState(initialStudioId);
  const [selectedUserId, setSelectedUserId] = useState<string>(
    initialData.selectedUser?.id ?? initialData.users[0]?.id ?? ""
  );

  // In-memory cache for smooth 0ms client switching
  const [cache, setCache] = useState<Record<string, ScheduleDataResponse>>({
    [`${initialMonthKey}-${initialStudioId}-${initialData.selectedUser?.id ?? ""}`]: initialData,
  });

  const cacheKey = `${selectedMonthKey}-${selectedStudioId}-${selectedUserId}`;
  const currentData = cache[cacheKey] ?? initialData;

  // Popover state for Month & Year picker
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const { year: currentYear, monthIndex: currentMonthIndex } = parseMonthKey(selectedMonthKey);
  const [pickerYear, setPickerYear] = useState<number>(currentYear);

  // User search popover combobox state
  const [userComboboxOpen, setUserComboboxOpen] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");

  // Batch action popup state
  const [batchActionOpen, setBatchActionOpen] = useState(false);

  // Calendar dates computation
  const { leadingBlankDays, days } = useMemo(
    () => getCalendarDays(currentYear, currentMonthIndex),
    [currentYear, currentMonthIndex]
  );

  // Previous month trailing days for leading blanks
  const prevMonthDays = useMemo(() => {
    const daysInPrevMonth = new Date(currentYear, currentMonthIndex, 0).getDate();
    const count = leadingBlankDays;
    const result: number[] = [];
    for (let i = count - 1; i >= 0; i--) {
      result.push(daysInPrevMonth - i);
    }
    return result;
  }, [currentYear, currentMonthIndex, leadingBlankDays]);

  // Next month leading days to complete the row / grid
  const nextMonthDays = useMemo(() => {
    const totalRendered = leadingBlankDays + days.length;
    const remainder = totalRendered % 7;
    const count = remainder === 0 ? 0 : 7 - remainder;
    const result: number[] = [];
    for (let i = 1; i <= count; i++) {
      result.push(i);
    }
    return result;
  }, [leadingBlankDays, days.length]);

  const prevMonthKey = useMemo(() => {
    const prev = new Date(Date.UTC(currentYear, currentMonthIndex - 1, 1));
    return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentYear, currentMonthIndex]);

  const nextMonthKey = useMemo(() => {
    const next = new Date(Date.UTC(currentYear, currentMonthIndex + 1, 1));
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentYear, currentMonthIndex]);

  // Sync pickerYear when currentYear changes
  React.useEffect(() => {
    setPickerYear(currentYear);
  }, [currentYear]);

  // Load schedule data dynamically
  const loadData = (mKey: string, sId: string, uId: string) => {
    const key = `${mKey}-${sId}-${uId}`;
    if (cache[key]) {
      setSelectedMonthKey(mKey);
      setSelectedStudioId(sId);
      setSelectedUserId(uId || cache[key].selectedUser?.id || "");
      return;
    }

    startTransition(async () => {
      try {
        const res = await fetchScheduleDataAction({
          monthKey: mKey,
          filterStudioId: sId,
          selectedUserId: uId,
        });

        const resolvedUserId = res.selectedUser?.id ?? uId;
        const fullKey = `${mKey}-${sId}-${resolvedUserId}`;

        setCache((prev) => ({
          ...prev,
          [key]: res,
          [fullKey]: res,
        }));
        setSelectedMonthKey(mKey);
        setSelectedStudioId(sId);
        setSelectedUserId(resolvedUserId);
      } catch (err) {
        console.error("Failed to fetch schedule data:", err);
      }
    });
  };

  const handleSwitchStudio = (studioId: string) => {
    loadData(selectedMonthKey, studioId, "");
  };

  const handleSwitchUser = (userId: string) => {
    setUserComboboxOpen(false);
    loadData(selectedMonthKey, selectedStudioId, userId);
  };

  const handleSwitchMonth = (monthKey: string) => {
    setMonthPickerOpen(false);
    loadData(monthKey, selectedStudioId, selectedUserId);
  };

  function getDateKey(date: Date | string) {
    if (typeof date === "string") return date.slice(0, 10);
    return formatDateKey(date);
  }

  // Schedule fast lookups
  const scheduleByDate = useMemo(() => {
    const map = new Map<string, { workDate: Date | string; workMode: string; note: string | null }>();
    for (const s of currentData.schedules) {
      map.set(getDateKey(s.workDate), s);
    }
    return map;
  }, [currentData.schedules]);

  const attendanceMap = useMemo(() => {
    const map = new Map<string, { status: string; workMode: string }>();
    for (const a of currentData.attendanceRecords) {
      const key = typeof a.attendanceDate === "string" ? a.attendanceDate.slice(0, 10) : a.attendanceDate.toISOString().slice(0, 10);
      map.set(key, { status: a.status, workMode: a.workMode });
    }
    return map;
  }, [currentData.attendanceRecords]);

  // Holiday map: dateKey → events
  const holidayMap = useMemo(() => {
    const map = new Map<string, { title: string; type: string }[]>();
    for (const ev of currentData.calendarEvents) {
      const start = new Date(ev.startDate).getTime();
      const end = new Date(ev.endDate).getTime();
      for (const day of days) {
        const [y, m, d] = day.dateKey.split("-").map(Number);
        const dayTs = Date.UTC(y, m - 1, d);
        if (dayTs >= start && dayTs <= end) {
          const list = map.get(day.dateKey) ?? [];
          list.push({ title: ev.title, type: ev.type });
          map.set(day.dateKey, list);
        }
      }
    }
    return map;
  }, [currentData.calendarEvents, days]);

  const todayKey = formatDateKey(dateOnly());
  const totalDaysInMonth = days.length;
  const wfoCount = Math.max(0, totalDaysInMonth - currentData.wfhCount);

  // Optimistic Toggle Handler
  const handleToggleDayMode = async (dateKey: string, currentIsWfh: boolean) => {
    if (!currentData.selectedUser) return;
    const targetUserId = currentData.selectedUser.id;

    // Optimistically update local cache
    const currentSchedules = [...currentData.schedules];
    let newSchedules = [];
    let newWfhCount = currentData.wfhCount;

    if (currentIsWfh) {
      // Switch to WFO (remove schedule)
      newSchedules = currentSchedules.filter((s) => getDateKey(s.workDate) !== dateKey);
      newWfhCount = Math.max(0, newWfhCount - 1);
    } else {
      // Switch to WFH (add/update schedule)
      const filtered = currentSchedules.filter((s) => getDateKey(s.workDate) !== dateKey);
      newSchedules = [...filtered, { workDate: dateKey, workMode: "WFH", note: "WFH set by Super Admin" }];
      newWfhCount = newWfhCount + 1;
    }

    setCache((prev) => ({
      ...prev,
      [cacheKey]: {
        ...currentData,
        schedules: newSchedules,
        wfhCount: newWfhCount,
      },
    }));

    try {
      if (currentIsWfh) {
        await resetWfoScheduleAction(targetUserId, dateKey);
      } else {
        await setWfhScheduleAction(targetUserId, dateKey);
      }
    } catch (err) {
      console.error("Failed to toggle schedule:", err);
      // Revert on error
      loadData(selectedMonthKey, selectedStudioId, selectedUserId);
    }
  };

  // Batch actions handler
  const handleBatchSetFridaysWFH = async () => {
    if (!currentData.selectedUser) return;
    setBatchActionOpen(false);

    const fridayDateKeys = days
      .filter((day) => day.date.getDay() === 5)
      .map((day) => day.dateKey);

    startTransition(async () => {
      try {
        await batchSetScheduleAction({
          userId: currentData.selectedUser!.id,
          dateKeys: fridayDateKeys,
          mode: "WFH",
        });
        // Reload fresh data
        const res = await fetchScheduleDataAction({
          monthKey: selectedMonthKey,
          filterStudioId: selectedStudioId,
          selectedUserId: currentData.selectedUser!.id,
        });
        setCache((prev) => ({ ...prev, [cacheKey]: res }));
      } catch (err) {
        console.error("Batch action failed:", err);
      }
    });
  };

  const handleResetMonth = async () => {
    if (!currentData.selectedUser) return;
    setBatchActionOpen(false);

    startTransition(async () => {
      try {
        await resetMonthScheduleAction({
          userId: currentData.selectedUser!.id,
          monthKey: selectedMonthKey,
        });
        const res = await fetchScheduleDataAction({
          monthKey: selectedMonthKey,
          filterStudioId: selectedStudioId,
          selectedUserId: currentData.selectedUser!.id,
        });
        setCache((prev) => ({ ...prev, [cacheKey]: res }));
      } catch (err) {
        console.error("Reset month failed:", err);
      }
    });
  };

  // Filtered users for combobox
  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.toLowerCase().trim();
    if (!q) return currentData.users;
    return currentData.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.defaultStudio?.name ?? "").toLowerCase().includes(q)
    );
  }, [currentData.users, userSearchQuery]);

  return (
    <div className={cn("space-y-6 w-full max-w-full transition-opacity duration-200", isPending && "opacity-65")}>
      {/* 1. Top Bento KPI Strip */}
      <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-900/40 p-1 shadow-xs backdrop-blur-sm">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/60 dark:divide-zinc-800/60">
          {/* Metric 1: Visible Active Members */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Team Members</span>
              <UsersRound className="size-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-baseline gap-1.5">
                <span>{currentData.users.length}</span>
                <span className="text-sm font-normal text-zinc-500">Active</span>
                {isPending && <LoadingSpinner size={14} className="text-zinc-400 ml-1" />}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {selectedStudioId === "all" ? "Across all studios" : "In selected studio"}
              </p>
            </div>
          </div>

          {/* Metric 2: Required WFO */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Required WFO</span>
              <CalendarDays className="size-4 text-zinc-700 dark:text-zinc-300" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                {wfoCount} <span className="text-sm font-normal text-zinc-500">Days</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Standard in-studio workdays
              </p>
            </div>
          </div>

          {/* Metric 3: Scheduled WFH */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Scheduled WFH</span>
              <Home className="size-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight">
                {currentData.wfhCount} <span className="text-sm font-normal text-zinc-500">Days</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Approved remote workdays
              </p>
            </div>
          </div>

          {/* Metric 4: Studio Off & Holidays */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Events & Off-Days</span>
              <Briefcase className="size-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight">
                {currentData.calendarEvents.length} <span className="text-sm font-normal text-zinc-500">Events</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Holidays & special rules
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Scope Bar: Studio Segmented Tabs, Member Combobox, and Month Navigator */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Left Tools: Studio Tabs & User Combobox */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Studio Filter Pills for Super Admin */}
          {isSuperAdmin && (
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/80 p-0.5 rounded-xl border border-zinc-200 dark:border-zinc-700/60 overflow-x-auto scrollbar-none max-w-full">
              <button
                type="button"
                onClick={() => handleSwitchStudio("all")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0",
                  selectedStudioId === "all"
                    ? "bg-white dark:bg-zinc-950 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                )}
              >
                All Studios
              </button>
              {studios.map((studio) => (
                <button
                  key={studio.id}
                  type="button"
                  onClick={() => handleSwitchStudio(studio.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0",
                    selectedStudioId === studio.id
                      ? "bg-white dark:bg-zinc-950 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  )}
                >
                  {studio.name}
                </button>
              ))}
            </div>
          )}

          {/* Member Search Combobox */}
          <Popover open={userComboboxOpen} onOpenChange={setUserComboboxOpen}>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className="flex items-center justify-between gap-2 h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-900 dark:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-2xs cursor-pointer min-w-[200px]"
                />
              }
            >
              <div className="flex items-center gap-2 truncate">
                <div className="size-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold flex items-center justify-center text-[10px] shrink-0">
                  {currentData.selectedUser?.name.charAt(0).toUpperCase() ?? "U"}
                </div>
                <span className="truncate">{currentData.selectedUser?.name ?? "Select Member..."}</span>
              </div>
              <ChevronsUpDown className="size-3.5 text-zinc-400 shrink-0 ml-1" />
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={6} className="w-72 p-2 z-50">
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                  <Input
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search member..."
                    className="pl-8 h-8 text-xs bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto space-y-0.5 scrollbar-thin">
                  {filteredUsers.length === 0 ? (
                    <div className="py-4 text-center text-xs text-zinc-400">No members found.</div>
                  ) : (
                    filteredUsers.map((u) => {
                      const isSelected = u.id === currentData.selectedUser?.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleSwitchUser(u.id)}
                          className={cn(
                            "w-full flex items-center justify-between gap-2 p-2 rounded-lg text-left text-xs transition-colors cursor-pointer",
                            isSelected
                              ? "bg-zinc-100 dark:bg-zinc-800 font-bold text-zinc-900 dark:text-zinc-100"
                              : "hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                          )}
                        >
                          <div className="truncate">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{u.name}</div>
                            <div className="text-[10px] text-zinc-400 truncate">
                              {u.defaultStudio?.name ?? "No Studio"} • {u.role}
                            </div>
                          </div>
                          {isSelected && <Check className="size-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Right Tools: Month Switcher & Batch Actions */}
        <div className="flex items-center gap-2">
          {/* Smooth Month Switcher */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xs">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={isPending}
              onClick={() => handleSwitchMonth(prevMonthKey)}
              className="size-8 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Previous Month"
            >
              <ChevronLeft className="size-4" />
            </Button>

            {/* Month Popover Grid */}
            <Popover open={monthPickerOpen} onOpenChange={setMonthPickerOpen}>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className="flex items-center justify-center gap-1.5 px-3 py-1 text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 min-w-[140px] rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  />
                }
              >
                <CalendarIcon className="size-3.5 text-zinc-400" />
                <span>{currentData.monthLabel}</span>
                {isPending && <LoadingSpinner size={12} className="text-zinc-400 ml-0.5" />}
              </PopoverTrigger>
              <PopoverContent align="center" sideOffset={6} className="w-64 p-3 z-50">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setPickerYear((y) => y - 1)}
                      className="size-7 rounded-md cursor-pointer"
                    >
                      <ChevronLeft className="size-3.5" />
                    </Button>
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {pickerYear}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setPickerYear((y) => y + 1)}
                      className="size-7 rounded-md cursor-pointer"
                    >
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-3 gap-1.5">
                    {MONTH_NAMES.map((mName, idx) => {
                      const mKey = `${pickerYear}-${String(idx + 1).padStart(2, "0")}`;
                      const isCurrentSelected = selectedMonthKey === mKey;

                      return (
                        <button
                          key={mName}
                          type="button"
                          onClick={() => handleSwitchMonth(mKey)}
                          className={cn(
                            "px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center",
                            isCurrentSelected
                              ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                              : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                          )}
                        >
                          {mName.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            <Button
              variant="ghost"
              size="icon-sm"
              disabled={isPending}
              onClick={() => handleSwitchMonth(nextMonthKey)}
              className="size-8 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Next Month"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          {/* Quick Batch Actions Toolbar (Super Admin only) */}
          {isSuperAdmin && (
            <Popover open={batchActionOpen} onOpenChange={setBatchActionOpen}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isPending || !currentData.selectedUser}
                    className="h-9 px-3 text-xs font-bold gap-1.5 cursor-pointer border-zinc-200 dark:border-zinc-800 shadow-2xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  />
                }
              >
                <Sparkles className="size-3.5 text-amber-500" />
                <span className="hidden sm:inline">Quick Fill</span>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={6} className="w-56 p-2 z-50">
                <div className="space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Schedule Presets
                  </div>
                  <button
                    type="button"
                    onClick={handleBatchSetFridaysWFH}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <Home className="size-3.5 text-blue-500" />
                    <span>Set All Fridays to WFH</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetMonth}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Reset Month to Default</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {/* 3. Shadcn Styled Interactive Calendar Grid */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shadow-xs p-4 sm:p-5">
        {/* Selected Member Header Card */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center font-bold text-sm text-zinc-800 dark:text-zinc-200">
              {currentData.selectedUser?.name.charAt(0).toUpperCase() ?? "U"}
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                {currentData.selectedUser ? currentData.selectedUser.name : "No member selected"}
              </h3>
              <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
                <Building2 className="size-3 text-zinc-400" />
                <span>{currentData.selectedUser?.defaultStudio?.name ?? "No default studio"}</span>
                {currentData.selectedUser?.placements[0]?.studio.name && (
                  <span>• Placed in {currentData.selectedUser.placements[0].studio.name}</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-bold px-2.5 py-0.5 bg-zinc-50 dark:bg-zinc-900">
              {wfoCount} WFO • {currentData.wfhCount} WFH
            </Badge>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-xs font-bold text-zinc-400 uppercase tracking-wider">
          {dayLabels.map((label, idx) => {
            const jsDayOfWeek = (idx + 1) % 7;
            const isOff = currentData.offDaysOfWeek.includes(jsDayOfWeek);
            const isOpt = currentData.optionalDaysOfWeek.includes(jsDayOfWeek);

            return (
              <div key={label} className="py-1">
                <span>{label}</span>
                {isOpt && <span className="text-[9px] text-sky-500 ml-1 lowercase">(opt)</span>}
              </div>
            );
          })}
        </div>

        {/* Calendar Days Matrix */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {/* Leading previous month days (Muted) */}
          {prevMonthDays.map((dayNum, index) => (
            <div
              key={`prev-blank-${index}`}
              className="min-h-[90px] sm:min-h-[115px] p-2 sm:p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 flex flex-col justify-between select-none pointer-events-none"
            >
              <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600">
                {dayNum}
              </span>
            </div>
          ))}

          {/* Actual Month Days */}
          {days.map((day) => {
            const schedule = scheduleByDate.get(day.dateKey);
            const attendance = attendanceMap.get(day.dateKey);
            const isWfh = schedule?.workMode === "WFH";
            const isCurrentDay = day.dateKey === todayKey;
            const isPastDay = day.dateKey < todayKey;

            const dayOfWeek = day.date.getDay();
            const isStudioOffDay = currentData.offDaysOfWeek.includes(dayOfWeek);
            const isOptionalDay = currentData.optionalDaysOfWeek.includes(dayOfWeek);

            const dayHolidays = holidayMap.get(day.dateKey) ?? [];
            const hasHoliday = dayHolidays.some(
              (h) => h.type === "NATIONAL_HOLIDAY" || h.type === "COMPANY_LEAVE" || h.type === "REGULAR_OFF_DAY"
            );
            const hasReplacement = dayHolidays.some((h) => h.type === "REPLACEMENT_WORKDAY");
            const isRealHoliday = hasHoliday && !hasReplacement;

            const isInteractive = isSuperAdmin && !isRealHoliday && !isStudioOffDay && !isPastDay && Boolean(currentData.selectedUser);

            return (
              <div
                key={day.dateKey}
                className={cn(
                  "min-h-[90px] sm:min-h-[115px] p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all relative group",
                  isRealHoliday || isStudioOffDay
                    ? "bg-zinc-50/70 dark:bg-zinc-900/40 border-zinc-200/50 dark:border-zinc-800/50"
                    : isOptionalDay
                    ? "bg-sky-50/30 dark:bg-sky-950/20 border-sky-200/40 dark:border-sky-900/40"
                    : isWfh
                    ? "bg-blue-50/40 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-900/50"
                    : "bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800",
                  isCurrentDay && "ring-2 ring-blue-600/40 border-blue-500 shadow-2xs"
                )}
              >
                {/* Day Header: Number and Mode Badge */}
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-xs font-bold",
                        isCurrentDay
                          ? "text-blue-600 dark:text-blue-400 font-extrabold"
                          : isRealHoliday || isStudioOffDay
                          ? "text-zinc-400 dark:text-zinc-600"
                          : "text-zinc-900 dark:text-zinc-100"
                      )}
                    >
                      {day.dayNumber}
                    </span>

                    {/* Mode / Attendance / Holiday Badge */}
                    {isRealHoliday ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                        Holiday
                      </span>
                    ) : attendance ? (
                      <span
                        className={cn(
                          "text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border",
                          attendance.status === "PRESENT" || attendance.status === "ON_TIME"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
                            : attendance.status === "LATE"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900"
                            : attendance.status === "WFH"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-900"
                        )}
                      >
                        {attendance.status}
                      </span>
                    ) : isWfh ? (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                        WFH
                      </span>
                    ) : !isStudioOffDay ? (
                      <span className="text-[9px] font-medium text-zinc-400 dark:text-zinc-500">
                        WFO
                      </span>
                    ) : null}
                  </div>

                  {/* Holiday / Calendar Events List */}
                  {dayHolidays.length > 0 && (
                    <div className="mt-1.5 space-y-1">
                      {dayHolidays.map((ev, i) => (
                        <div
                          key={i}
                          className={cn(
                            "truncate rounded px-1.5 py-0.5 text-[9px] font-bold leading-tight border",
                            EVENT_COLORS[ev.type] ?? "bg-zinc-100 text-zinc-600 border-zinc-200"
                          )}
                          title={ev.title}
                        >
                          {ev.title}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Quick One-Click Toggle Action */}
                {isInteractive && (
                  <div className="mt-2 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => handleToggleDayMode(day.dateKey, isWfh)}
                      className={cn(
                        "w-full py-1 px-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer border shadow-2xs",
                        isWfh
                          ? "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                          : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700 shadow-xs"
                      )}
                    >
                      <span>{isWfh ? "Switch to WFO" : "Set WFH"}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Trailing next month days (Muted) */}
          {nextMonthDays.map((dayNum, index) => (
            <div
              key={`next-blank-${index}`}
              className="min-h-[90px] sm:min-h-[115px] p-2 sm:p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 flex flex-col justify-between select-none pointer-events-none"
            >
              <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600">
                {dayNum}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
