"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  format,
  parseISO,
  isSameDay,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isToday,
} from "date-fns";
import {
  CalendarCheck2,
  CheckCheck,
  Clock3,
  Scale,
  CalendarDays,
  Table2,
  ChevronLeft,
  ChevronRight,
  Search,
  Printer,
  FileEdit,
  Building2,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Calendar as CalendarIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getMood } from "@/lib/moods";
import { fetchMonthlyAttendanceAction } from "./actions";

export type AttendanceRecordItem = {
  id: string;
  attendanceDate: Date | string;
  workMode: string;
  status: string;
  checkInAt: Date | string | null;
  checkOutAt: Date | string | null;
  lateMinutes: number;
  earlyCheckoutMinutes: number;
  mood?: string | null;
  moodNote?: string | null;
  wfhPlan?: string | null;
  wfhReport?: string | null;
  isManualCorrection?: boolean;
  extraWorkdayBalanceApplied?: boolean;
  locationValidationStatus?: string;
  distanceMeters?: number | null;
  ownerStudio: { id: string; name: string };
  locationStudio?: { id: string; name: string } | null;
  corrections?: Array<{
    id: string;
    status: string;
    newStatus: string | null;
    createdAt: Date | string;
  }>;
};

export type MonthlyStats = {
  total: number;
  onTime: number;
  late: number;
  wfh: number;
  alpha: number;
  leave: number;
  onTimeRate: number;
  totalLateMinutes: number;
  totalEarlyMinutes: number;
  workDayBalance: number;
};

type Props = {
  records: AttendanceRecordItem[];
  stats: MonthlyStats;
  selectedMonthKey: string; // YYYY-MM
  monthLabel: string;
  maxCorrectionDays?: number;
  userName?: string;
};

const statusLabel: Record<string, string> = {
  PRESENT: "Present",
  ON_TIME: "On Time",
  LATE: "Late",
  WFH: "WFH",
  PERMISSION: "Permission",
  SICK: "Sick",
  DISPENSATION: "Dispensation",
  LEAVE: "Annual Leave",
  ALPHA: "Alpha",
  HOLIDAY: "Holiday",
  OFF_DAY: "Off Day",
};

const statusBadgeStyle: Record<string, { badgeClass: string; dotClass: string }> = {
  ON_TIME: {
    badgeClass: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/40",
    dotClass: "bg-emerald-500",
  },
  PRESENT: {
    badgeClass: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/40",
    dotClass: "bg-emerald-500",
  },
  LATE: {
    badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/40",
    dotClass: "bg-amber-500",
  },
  WFH: {
    badgeClass: "bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900/40",
    dotClass: "bg-blue-500",
  },
  ALPHA: {
    badgeClass: "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900/40",
    dotClass: "bg-rose-500",
  },
  SICK: {
    badgeClass: "bg-violet-50 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300 border-violet-200 dark:border-violet-900/40",
    dotClass: "bg-violet-500",
  },
  PERMISSION: {
    badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/40",
    dotClass: "bg-amber-500",
  },
  DISPENSATION: {
    badgeClass: "bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300 border-teal-200 dark:border-teal-900/40",
    dotClass: "bg-teal-500",
  },
  LEAVE: {
    badgeClass: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-900/40",
    dotClass: "bg-sky-500",
  },
  HOLIDAY: {
    badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700",
    dotClass: "bg-zinc-400",
  },
  OFF_DAY: {
    badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700",
    dotClass: "bg-zinc-400",
  },
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

function formatFullDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

function formatTime(date: Date | string | null | undefined) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

function getIsoDateKey(date: Date | string) {
  if (typeof date === "string") return date.slice(0, 10);
  return date.toISOString().slice(0, 10);
}

export function RiwayatPresensiClient({
  records: initialRecords,
  stats: initialStats,
  selectedMonthKey: initialMonthKey,
  monthLabel: initialMonthLabel,
  maxCorrectionDays = 14,
  userName,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [selectedMonthKey, setSelectedMonthKey] = useState(initialMonthKey);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Client-side cache to enable instant 0ms switching between previously loaded months
  const [dataCache, setDataCache] = useState<
    Record<string, { records: AttendanceRecordItem[]; stats: MonthlyStats; monthLabel: string }>
  >({
    [initialMonthKey]: {
      records: initialRecords,
      stats: initialStats,
      monthLabel: initialMonthLabel,
    },
  });

  const activeData = dataCache[selectedMonthKey] ?? {
    records: initialRecords,
    stats: initialStats,
    monthLabel: initialMonthLabel,
  };

  const records = activeData.records;
  const stats = activeData.stats;
  const monthLabel = activeData.monthLabel;

  const [viewMode, setViewMode] = useState<"table" | "calendar">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecordItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Current active date
  const currentMonthDate = useMemo(() => {
    const [year, month] = selectedMonthKey.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, 1));
  }, [selectedMonthKey]);

  // Year for month picker popup
  const [pickerYear, setPickerYear] = useState<number>(currentMonthDate.getUTCFullYear());

  const prevMonthKey = useMemo(() => {
    const prev = subMonths(currentMonthDate, 1);
    return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentMonthDate]);

  const nextMonthKey = useMemo(() => {
    const next = addMonths(currentMonthDate, 1);
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentMonthDate]);

  // Smooth client-side month switch without URL navigation/page reload
  const handleSwitchMonth = (targetMonthKey: string) => {
    if (targetMonthKey === selectedMonthKey) return;

    if (dataCache[targetMonthKey]) {
      setSelectedMonthKey(targetMonthKey);
      return;
    }

    startTransition(async () => {
      try {
        const result = await fetchMonthlyAttendanceAction(targetMonthKey);
        setDataCache((prev) => ({
          ...prev,
          [targetMonthKey]: result,
        }));
        setSelectedMonthKey(targetMonthKey);
      } catch (err) {
        console.error("Failed to fetch monthly records:", err);
      }
    });
  };

  // Map records by ISO date key for quick calendar lookup
  const recordsByDateKey = useMemo(() => {
    const map = new Map<string, AttendanceRecordItem>();
    for (const record of records) {
      const key = getIsoDateKey(record.attendanceDate);
      map.set(key, record);
    }
    return map;
  }, [records]);

  // Calendar days generation
  const calendarDays = useMemo(() => {
    const start = startOfMonth(currentMonthDate);
    const end = endOfMonth(currentMonthDate);
    return eachDayOfInterval({ start, end });
  }, [currentMonthDate]);

  const startDayOffset = useMemo(() => {
    const day = getDay(startOfMonth(currentMonthDate)); // 0 is Sunday
    return day;
  }, [currentMonthDate]);

  // Filtered table records
  const filteredRecords = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return records.filter((r) => {
      // Status Filter
      if (statusFilter !== "ALL") {
        if (statusFilter === "ON_TIME" && !(r.status === "ON_TIME" || r.status === "PRESENT")) return false;
        if (statusFilter === "LATE" && r.status !== "LATE") return false;
        if (statusFilter === "ALPHA" && r.status !== "ALPHA") return false;
        if (statusFilter === "WFH" && r.status !== "WFH" && r.workMode !== "WFH") return false;
        if (statusFilter === "LEAVE" && !(r.status === "SICK" || r.status === "PERMISSION" || r.status === "LEAVE" || r.status === "DISPENSATION")) return false;
      }

      // Search Query Filter
      if (q) {
        const dateStr = formatDate(r.attendanceDate).toLowerCase();
        const modeStr = r.workMode.toLowerCase();
        const statusStr = (statusLabel[r.status] ?? r.status).toLowerCase();
        const studioStr = r.ownerStudio.name.toLowerCase();
        const locStr = (r.locationStudio?.name ?? "").toLowerCase();

        return (
          dateStr.includes(q) ||
          modeStr.includes(q) ||
          statusStr.includes(q) ||
          studioStr.includes(q) ||
          locStr.includes(q)
        );
      }

      return true;
    });
  }, [records, statusFilter, searchQuery]);

  const handleOpenDetail = (record: AttendanceRecordItem) => {
    setSelectedRecord(record);
    setDrawerOpen(true);
  };

  const handlePrint = () => {
    window.print();
  };

  // Check if a record is eligible for correction (H-0 to H-maxCorrectionDays)
  const isCorrectionEligible = (record: AttendanceRecordItem) => {
    const today = new Date();
    const recordDate = new Date(record.attendanceDate);
    const diffTime = today.getTime() - recordDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= maxCorrectionDays;
  };

  const selectedRecordConfig = selectedRecord
    ? statusBadgeStyle[selectedRecord.status] ?? {
        badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
        dotClass: "bg-zinc-400",
      }
    : null;

  return (
    <div className={cn("space-y-6 w-full max-w-full transition-opacity duration-200", isPending && "opacity-60")}>
      {/* 1. Sleek Bento KPI Strip */}
      <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-900/40 p-1 shadow-xs backdrop-blur-sm">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/60 dark:divide-zinc-800/60">
          {/* Metric 1: Total Attendance */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Total Logged</span>
              <CalendarCheck2 className="size-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-baseline gap-1.5">
                <span>{stats.total}</span>
                <span className="text-sm font-normal text-zinc-500">Days</span>
                {isPending && <Loader2 className="size-3.5 animate-spin text-zinc-400 ml-1" />}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {stats.wfh} WFH • {stats.total - stats.wfh} WFO
              </p>
            </div>
          </div>

          {/* Metric 2: On-Time Rate */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>On-Time Rate</span>
              <CheckCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
                {stats.onTimeRate}%
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {stats.onTime} of {stats.total} on-time days
              </p>
            </div>
          </div>

          {/* Metric 3: Late Duration */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Late Time</span>
              <Clock3 className="size-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight">
                {stats.totalLateMinutes} <span className="text-sm font-normal text-zinc-500">Mins</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {stats.late} late day{stats.late !== 1 ? "s" : ""} recorded
              </p>
            </div>
          </div>

          {/* Metric 4: Workday Balance */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <span>Workday Balance</span>
              <Scale className="size-4 text-violet-600 dark:text-violet-400" />
            </div>
            <div className="mt-3">
              <div className={cn(
                "text-2xl sm:text-3xl font-extrabold tracking-tight",
                stats.workDayBalance >= 0 ? "text-violet-600 dark:text-violet-400" : "text-rose-600 dark:text-rose-400"
              )}>
                {stats.workDayBalance >= 0 ? `+${stats.workDayBalance}` : stats.workDayBalance}{" "}
                <span className="text-sm font-normal text-zinc-500">Days</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Extra & replacement days balance
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Controls Bar: Month Navigator with Popover Picker, View Switcher, and Export */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Smooth Month Switcher with Popover Grid */}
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

          {/* Month Popover Picker */}
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className="flex items-center justify-center gap-1.5 px-3 py-1 text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 min-w-[140px] rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
                />
              }
            >
              <CalendarIcon className="size-3.5 text-zinc-400" />
              <span>{monthLabel}</span>
              {isPending && <Loader2 className="size-3 animate-spin text-zinc-400 ml-0.5" />}
            </PopoverTrigger>
            <PopoverContent align="center" sideOffset={6} className="w-64 p-3 z-50">
              <div className="flex flex-col gap-3">
                {/* Year Header */}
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

                {/* 12 Months Grid */}
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTH_NAMES.map((mName, idx) => {
                    const mKey = `${pickerYear}-${String(idx + 1).padStart(2, "0")}`;
                    const isCurrentSelected = selectedMonthKey === mKey;

                    return (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => {
                          handleSwitchMonth(mKey);
                          setPickerOpen(false);
                        }}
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

        {/* Right Tools: View Toggle & Print */}
        <div className="flex items-center gap-2">
          {/* Dual-View Mode Switcher */}
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/80 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700/60">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
                viewMode === "table"
                  ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xs"
                  : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              )}
            >
              <Table2 className="size-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
                viewMode === "calendar"
                  ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xs"
                  : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              )}
            >
              <CalendarDays className="size-3.5" />
              <span>Calendar</span>
            </button>
          </div>

          {/* Export / Print Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="h-8 px-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shadow-none"
          >
            <Printer className="size-3.5 mr-1.5" />
            <span>Print</span>
          </Button>
        </div>
      </div>

      {/* 3. Filter Pills & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Status Filter Segmented Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { key: "ALL", label: "All", count: records.length },
            { key: "ON_TIME", label: "On Time", count: stats.onTime },
            { key: "LATE", label: "Late", count: stats.late },
            { key: "WFH", label: "WFH", count: stats.wfh },
            { key: "ALPHA", label: "Alpha", count: stats.alpha },
            { key: "LEAVE", label: "Leave/Sick", count: stats.leave },
          ].map((pill) => {
            const isSelected = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 border",
                  isSelected
                    ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent shadow-xs"
                    : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                )}
              >
                <span>{pill.label}</span>
                <span className={cn("text-[10px] font-normal opacity-70", isSelected && "font-semibold")}>
                  ({pill.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Field */}
        <div className="relative w-full sm:w-60 shrink-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search records..."
            className="pl-8 h-8 text-xs bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
          />
        </div>
      </div>

      {/* 4. Main View Area (Table View or Visual Calendar View) */}
      {viewMode === "table" ? (
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-zinc-50/70 dark:bg-zinc-900/50">
                <TableRow className="hover:bg-transparent border-zinc-200/80 dark:border-zinc-800/80">
                  <TableHead className="w-[140px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Date</TableHead>
                  <TableHead className="w-[80px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Mode</TableHead>
                  <TableHead className="w-[130px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Status</TableHead>
                  <TableHead className="w-[150px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Check-in / Out</TableHead>
                  <TableHead className="w-[110px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Late / Early</TableHead>
                  <TableHead className="w-[140px] text-xs font-bold text-zinc-600 dark:text-zinc-300">Studio</TableHead>
                  <TableHead className="text-right text-xs font-bold text-zinc-600 dark:text-zinc-300">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-xs text-zinc-500">
                      No attendance records found for {monthLabel}.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRecords.map((record) => {
                    const badgeConfig = statusBadgeStyle[record.status] ?? {
                      badgeClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
                      dotClass: "bg-zinc-400",
                    };
                    const isEligible = isCorrectionEligible(record);

                    return (
                      <TableRow
                        key={record.id}
                        onClick={() => handleOpenDetail(record)}
                        className="cursor-pointer hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60 transition-colors border-zinc-100 dark:border-zinc-800/60"
                      >
                        {/* Date */}
                        <TableCell className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                          {formatDate(record.attendanceDate)}
                        </TableCell>

                        {/* Mode */}
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] font-bold px-1.5 py-0.2 rounded-md",
                              record.workMode === "WFH"
                                ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900"
                                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                            )}
                          >
                            {record.workMode}
                          </Badge>
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1.5",
                              badgeConfig.badgeClass
                            )}
                          >
                            <span className={cn("size-1.5 rounded-full", badgeConfig.dotClass)} />
                            <span>{statusLabel[record.status] ?? record.status}</span>
                          </Badge>
                        </TableCell>

                        {/* Check-in / Out Time */}
                        <TableCell className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                          {record.checkInAt ? (
                            <span className="font-mono">{formatTime(record.checkInAt)} - {formatTime(record.checkOutAt)}</span>
                          ) : (
                            <span className="text-zinc-400 italic">No check-in</span>
                          )}
                        </TableCell>

                        {/* Late / Early */}
                        <TableCell className="text-xs whitespace-nowrap">
                          {record.lateMinutes > 0 ? (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold text-[11px]">
                              +{record.lateMinutes}m late
                            </span>
                          ) : record.earlyCheckoutMinutes > 0 ? (
                            <span className="text-orange-600 dark:text-orange-400 text-[11px]">
                              -{record.earlyCheckoutMinutes}m early
                            </span>
                          ) : (
                            <span className="text-zinc-400 text-xs">-</span>
                          )}
                        </TableCell>

                        {/* Studio */}
                        <TableCell className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[140px]">
                          {record.ownerStudio?.name ?? "-"}
                        </TableCell>

                        {/* Action Column */}
                        <TableCell className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {isEligible && (
                              <Link
                                href={`/member/corrections?recordId=${record.id}`}
                                className={cn(
                                  buttonVariants({ variant: "ghost", size: "sm" }),
                                  "h-7 px-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                                )}
                                title="Submit correction for this record"
                              >
                                <FileEdit className="size-3 mr-1" />
                                <span>Correct</span>
                              </Link>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenDetail(record)}
                              className="h-7 px-2 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                            >
                              Details
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        /* Visual Monthly Calendar Heatmap View */
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 shadow-xs p-4 sm:p-5">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-xs font-bold text-zinc-400 uppercase tracking-wider">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {/* Empty slots before first day */}
            {Array.from({ length: startDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[85px] sm:min-h-[105px] rounded-xl bg-zinc-50/40 dark:bg-zinc-900/20 border border-transparent" />
            ))}

            {/* Monthly Days */}
            {calendarDays.map((dayDate) => {
              const dateKey = format(dayDate, "yyyy-MM-dd");
              const record = recordsByDateKey.get(dateKey);
              const isCurrentDay = isToday(dayDate);
              const badgeConfig = record ? statusBadgeStyle[record.status] : null;

              return (
                <div
                  key={dateKey}
                  onClick={() => record && handleOpenDetail(record)}
                  className={cn(
                    "min-h-[85px] sm:min-h-[105px] p-2 sm:p-2.5 rounded-xl border flex flex-col justify-between transition-all",
                    record
                      ? "bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-sm cursor-pointer"
                      : "bg-zinc-50/60 dark:bg-zinc-900/30 border-zinc-200/40 dark:border-zinc-800/40 text-zinc-400",
                    isCurrentDay && "ring-2 ring-blue-600/30 border-blue-500"
                  )}
                >
                  {/* Top Day Header */}
                  <div className="flex items-center justify-between">
                    <span className={cn("text-xs font-bold", isCurrentDay ? "text-blue-600 dark:text-blue-400" : "text-zinc-900 dark:text-zinc-100")}>
                      {format(dayDate, "d")}
                    </span>
                    {record && (
                      <span className="text-[9px] font-bold uppercase px-1 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                        {record.workMode}
                      </span>
                    )}
                  </div>

                  {/* Body Content / Status Chip */}
                  {record ? (
                    <div className="space-y-1 my-1">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[9px] sm:text-[10px] font-semibold px-1.5 py-0.2 rounded-md w-full justify-start truncate",
                          badgeConfig?.badgeClass
                        )}
                      >
                        <span className={cn("size-1 rounded-full shrink-0 mr-1", badgeConfig?.dotClass)} />
                        <span className="truncate">{statusLabel[record.status] ?? record.status}</span>
                      </Badge>
                      <div className="text-[9px] sm:text-[10px] text-zinc-500 font-mono hidden sm:block truncate">
                        {formatTime(record.checkInAt)} - {formatTime(record.checkOutAt)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] text-zinc-300 dark:text-zinc-600 italic">No log</div>
                  )}

                  {/* Bottom indicator */}
                  {record?.lateMinutes && record.lateMinutes > 0 ? (
                    <span className="text-[9px] text-amber-600 dark:text-amber-400 font-semibold truncate">
                      +{record.lateMinutes}m late
                    </span>
                  ) : (
                    <div />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Slide-Over Detail Sheet (Right Drawer) */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md p-0 overflow-y-auto border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          {selectedRecord && (
            <div className="flex flex-col h-full">
              {/* Sheet Header */}
              <SheetHeader className="p-6 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs font-bold px-2.5 py-0.5 rounded-full",
                      selectedRecordConfig?.badgeClass
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full mr-1.5", selectedRecordConfig?.dotClass)} />
                    {statusLabel[selectedRecord.status] ?? selectedRecord.status}
                  </Badge>
                  <Badge variant="outline" className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold">
                    {selectedRecord.workMode}
                  </Badge>
                </div>
                <SheetTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-2">
                  {formatFullDate(selectedRecord.attendanceDate)}
                </SheetTitle>
                <SheetDescription className="text-xs text-zinc-500">
                  Detailed attendance session log and studio verification data.
                </SheetDescription>
              </SheetHeader>

              {/* Sheet Body Breakdown */}
              <div className="p-6 space-y-5 flex-1">
                {/* Time Log Cards */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                    <span className="text-[10px] uppercase font-bold text-zinc-400">Check-in Time</span>
                    <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 font-mono mt-1">
                      {formatTime(selectedRecord.checkInAt)}
                    </p>
                    {selectedRecord.lateMinutes > 0 ? (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 mt-0.5">
                        <AlertCircle className="size-2.5" />
                        {selectedRecord.lateMinutes} mins late
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="size-2.5" />
                        On Time
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                    <span className="text-[10px] uppercase font-bold text-zinc-400">Check-out Time</span>
                    <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 font-mono mt-1">
                      {formatTime(selectedRecord.checkOutAt)}
                    </p>
                    {selectedRecord.earlyCheckoutMinutes > 0 ? (
                      <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold mt-0.5 block">
                        {selectedRecord.earlyCheckoutMinutes} mins early
                      </span>
                    ) : (
                      <span className="text-[10px] text-zinc-400 mt-0.5 block">
                        {selectedRecord.checkOutAt ? "Completed" : "Not checked out"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Studio & Location */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Studio & Location</h4>
                  <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 flex items-center gap-1.5">
                        <Building2 className="size-3.5 text-zinc-400" />
                        Owner Studio:
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{selectedRecord.ownerStudio.name}</span>
                    </div>

                    {selectedRecord.locationStudio && (
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500 flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-zinc-400" />
                          Scanned Studio:
                        </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{selectedRecord.locationStudio.name}</span>
                      </div>
                    )}

                    {selectedRecord.distanceMeters != null && (
                      <div className="flex items-center justify-between pt-1 border-t border-zinc-100 dark:border-zinc-800">
                        <span className="text-zinc-500">GPS Proximity:</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          {Math.round(selectedRecord.distanceMeters)}m from studio
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mood Note (if submitted) */}
                {selectedRecord.mood && (() => {
                  const moodDef = getMood(selectedRecord.mood);
                  return (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Shared Mood</h4>
                      <div className={cn("p-3 rounded-xl border flex items-start gap-2.5", moodDef.bgColor, moodDef.borderColor)}>
                        <span className="text-xl leading-none">{moodDef.emoji}</span>
                        <div>
                          <p className={cn("text-xs font-bold", moodDef.textColor)}>{moodDef.label}</p>
                          {selectedRecord.moodNote && (
                            <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5 italic">
                              &ldquo;{selectedRecord.moodNote}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* WFH Plan & Report (if WFH) */}
                {(selectedRecord.wfhPlan || selectedRecord.wfhReport) && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">WFH Deliverables</h4>
                    <div className="p-3.5 rounded-xl border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 space-y-2 text-xs">
                      {selectedRecord.wfhPlan && (
                        <div>
                          <span className="font-bold text-blue-900 dark:text-blue-200 block mb-0.5">Plan / Agenda:</span>
                          <p className="text-zinc-700 dark:text-zinc-300">{selectedRecord.wfhPlan}</p>
                        </div>
                      )}
                      {selectedRecord.wfhReport && (
                        <div className="pt-2 border-t border-blue-200/40 dark:border-blue-900/40">
                          <span className="font-bold text-blue-900 dark:text-blue-200 block mb-0.5">Work Report:</span>
                          <p className="text-zinc-700 dark:text-zinc-300">{selectedRecord.wfhReport}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Sheet Footer Action */}
              <div className="p-6 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/20">
                {isCorrectionEligible(selectedRecord) ? (
                  <Link
                    href={`/member/corrections?recordId=${selectedRecord.id}`}
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "w-full h-10 font-bold text-xs cursor-pointer shadow-sm flex items-center justify-center gap-2"
                    )}
                  >
                    <FileEdit className="size-4" />
                    <span>Request Correction for this Record</span>
                  </Link>
                ) : (
                  <div className="text-center text-xs text-zinc-400 italic">
                    Correction window closed (older than {maxCorrectionDays} days).
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
