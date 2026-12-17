"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, CalendarDays, ChevronLeft, ChevronRight, Printer, Search, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { cn } from "@/lib/infra/utils";
import { MONTH_NAMES, type MonthlyStats } from "./riwayat-helpers";

type Props = {
  selectedMonthKey: string;
  monthLabel: string;
  prevMonthKey: string;
  nextMonthKey: string;
  pickerYear: number;
  onPickerYearChange: (updater: (y: number) => number) => void;
  onSwitchMonth: (key: string) => void;
  viewMode: "table" | "calendar";
  onViewModeChange: (mode: "table" | "calendar") => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  totalCount: number;
  stats: MonthlyStats;
  isPending: boolean;
  onPrint: () => void;
};

export function RiwayatFilters(props: Props) {
  const {
    selectedMonthKey, monthLabel, prevMonthKey, nextMonthKey, pickerYear, onPickerYearChange,
    onSwitchMonth, viewMode, onViewModeChange, statusFilter, onStatusFilterChange,
    searchQuery, onSearchChange, totalCount, stats, isPending, onPrint,
  } = props;
  const [pickerOpen, setPickerOpen] = useState(false);

  const filterPills = [
    { key: "ALL", label: "All", count: totalCount },
    { key: "ON_TIME", label: "On Time", count: stats.onTime },
    { key: "LATE", label: "Late", count: stats.late },
    { key: "WFH", label: "WFH", count: stats.wfh },
    { key: "ALPHA", label: "Alpha", count: stats.alpha },
    { key: "LEAVE", label: "Leave/Sick", count: stats.leave },
  ];

  return (
    <>
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center justify-between md:justify-start gap-1.5 bg-white dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xs">
          <Button variant="ghost" size="icon-sm" disabled={isPending} onClick={() => onSwitchMonth(prevMonthKey)} className="size-8 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Previous Month">
            <ChevronLeft className="size-4" />
          </Button>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger render={<button type="button" className="flex items-center justify-center gap-1.5 px-3 py-1 text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 min-w-[140px] rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer" />}>
              <CalendarIcon className="size-3.5 text-zinc-400" />
              <span>{monthLabel}</span>
              {isPending && <LoadingSpinner size={12} className="text-zinc-400 ml-0.5" />}
            </PopoverTrigger>
            <PopoverContent align="center" sideOffset={6} className="w-64 p-3 z-50">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon-sm" onClick={() => onPickerYearChange((y) => y - 1)} className="size-7 rounded-md cursor-pointer">
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{pickerYear}</span>
                  <Button variant="ghost" size="icon-sm" onClick={() => onPickerYearChange((y) => y + 1)} className="size-7 rounded-md cursor-pointer">
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
                <Separator />
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTH_NAMES.map((mName, idx) => {
                    const mKey = `${pickerYear}-${String(idx + 1).padStart(2, "0")}`;
                    return (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => { onSwitchMonth(mKey); setPickerOpen(false); }}
                        className={cn(
                          "px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center",
                          selectedMonthKey === mKey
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
          <Button variant="ghost" size="icon-sm" disabled={isPending} onClick={() => onSwitchMonth(nextMonthKey)} className="size-8 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Next Month">
            <ChevronRight className="size-4" />
          </Button>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2">
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/80 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700/60">
            <button type="button" onClick={() => onViewModeChange("table")} className={cn("flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer", viewMode === "table" ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xs" : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200")}>
              <Table2 className="size-3.5" />
              <span>Table</span>
            </button>
            <button type="button" onClick={() => onViewModeChange("calendar")} className={cn("flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer", viewMode === "calendar" ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xs" : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200")}>
              <CalendarDays className="size-3.5" />
              <span>Calendar</span>
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={onPrint} className="min-h-9 h-9 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shadow-none">
            <Printer className="size-3.5 mr-1.5" />
            <span>Print</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {filterPills.map((pill) => {
            const isSelected = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onStatusFilterChange(pill.key)}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 border",
                  isSelected
                    ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent shadow-xs"
                    : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                )}
              >
                <span>{pill.label}</span>
                <span className={cn("text-[10px] font-normal opacity-70", isSelected && "font-semibold")}>({pill.count})</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-60 shrink-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
          <Input value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search records..." className="pl-8 h-8 text-xs bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800" />
        </div>
      </div>
    </>
  );
}
