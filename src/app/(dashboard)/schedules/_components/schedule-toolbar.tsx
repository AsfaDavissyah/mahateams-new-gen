"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, ChevronsUpDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { cn } from "@/lib/infra/utils";
import type { ScheduleUser } from "./schedule-types";
import { ScheduleBulkActions } from "./schedule-bulk-actions";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type Props = {
  isSuperAdmin: boolean;
  studios: Array<{ id: string; name: string }>;
  selectedStudioId: string;
  onSwitchStudio: (id: string) => void;
  users: ScheduleUser[];
  selectedUser: ScheduleUser | null;
  onSwitchUser: (id: string) => void;
  selectedMonthKey: string;
  monthLabel: string;
  currentYear: number;
  prevMonthKey: string;
  nextMonthKey: string;
  onSwitchMonth: (key: string) => void;
  isPending: boolean;
  onSetFridaysWfh: () => void;
  onResetMonth: () => void;
};

export function ScheduleToolbar(props: Props) {
  const {
    isSuperAdmin, studios, selectedStudioId, onSwitchStudio, users, selectedUser, onSwitchUser,
    selectedMonthKey, monthLabel, currentYear, prevMonthKey, nextMonthKey, onSwitchMonth,
    isPending, onSetFridaysWfh, onResetMonth,
  } = props;
  const [userComboboxOpen, setUserComboboxOpen] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(currentYear);

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.toLowerCase().trim();
    if (!q) return users;
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.defaultStudio?.name ?? "").toLowerCase().includes(q)
    );
  }, [users, userSearchQuery]);

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {isSuperAdmin && (
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/80 p-0.5 rounded-xl border border-zinc-200 dark:border-zinc-700/60 overflow-x-auto scrollbar-none max-w-full">
            <button type="button" onClick={() => onSwitchStudio("all")} className={cn("px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0", selectedStudioId === "all" ? "bg-white dark:bg-zinc-950 text-blue-600 dark:text-blue-400 shadow-xs" : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200")}>
              All Studios
            </button>
            {studios.map((studio) => (
              <button key={studio.id} type="button" onClick={() => onSwitchStudio(studio.id)} className={cn("px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0", selectedStudioId === studio.id ? "bg-white dark:bg-zinc-950 text-blue-600 dark:text-blue-400 shadow-xs" : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200")}>
                {studio.name}
              </button>
            ))}
          </div>
        )}

        <Popover open={userComboboxOpen} onOpenChange={setUserComboboxOpen}>
          <PopoverTrigger render={<button type="button" className="flex items-center justify-between gap-2 h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-900 dark:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-2xs cursor-pointer w-full sm:w-auto sm:min-w-[200px]" />}>
            <div className="flex items-center gap-2 truncate">
              <div className="size-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold flex items-center justify-center text-[10px] shrink-0">
                {selectedUser?.name.charAt(0).toUpperCase() ?? "U"}
              </div>
              <span className="truncate">{selectedUser?.name ?? "Select Member..."}</span>
            </div>
            <ChevronsUpDown className="size-3.5 text-zinc-400 shrink-0 ml-1" />
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-72 p-2 z-50">
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                <Input value={userSearchQuery} onChange={(e) => setUserSearchQuery(e.target.value)} placeholder="Search member..." className="pl-8 h-8 text-xs bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800" />
              </div>
              <div className="max-h-56 overflow-y-auto space-y-0.5 scrollbar-thin">
                {filteredUsers.length === 0 ? (
                  <div className="py-4 text-center text-xs text-zinc-400">No members found.</div>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelected = u.id === selectedUser?.id;
                    return (
                      <button key={u.id} type="button" onClick={() => { setUserComboboxOpen(false); onSwitchUser(u.id); }} className={cn("w-full flex items-center justify-between gap-2 p-2 rounded-lg text-left text-xs transition-colors cursor-pointer", isSelected ? "bg-zinc-100 dark:bg-zinc-800 font-bold text-zinc-900 dark:text-zinc-100" : "hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300")}>
                        <div className="truncate">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{u.name}</div>
                          <div className="text-[10px] text-zinc-400 truncate">{u.defaultStudio?.name ?? "No Studio"} • {u.role}</div>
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

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex items-center justify-between sm:justify-start gap-1.5 bg-white dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xs">
          <Button variant="ghost" size="icon-sm" disabled={isPending} onClick={() => onSwitchMonth(prevMonthKey)} className="size-8 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Previous Month">
            <ChevronLeft className="size-4" />
          </Button>
          <Popover
            open={monthPickerOpen}
            onOpenChange={(open) => {
              if (open) setPickerYear(currentYear);
              setMonthPickerOpen(open);
            }}
          >
            <PopoverTrigger render={<button type="button" className="flex items-center justify-center gap-1.5 px-3 py-1 text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 min-w-[140px] rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer" />}>
              <CalendarIcon className="size-3.5 text-zinc-400" />
              <span>{monthLabel}</span>
              {isPending && <LoadingSpinner size={12} className="text-zinc-400 ml-0.5" />}
            </PopoverTrigger>
            <PopoverContent align="center" sideOffset={6} className="w-64 p-3 z-50">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon-sm" onClick={() => setPickerYear((y) => y - 1)} className="size-7 rounded-md cursor-pointer"><ChevronLeft className="size-3.5" /></Button>
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{pickerYear}</span>
                  <Button variant="ghost" size="icon-sm" onClick={() => setPickerYear((y) => y + 1)} className="size-7 rounded-md cursor-pointer"><ChevronRight className="size-3.5" /></Button>
                </div>
                <Separator />
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTH_NAMES.map((mName, idx) => {
                    const mKey = `${pickerYear}-${String(idx + 1).padStart(2, "0")}`;
                    return (
                      <button key={mName} type="button" onClick={() => { setMonthPickerOpen(false); onSwitchMonth(mKey); }} className={cn("px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center", selectedMonthKey === mKey ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900" : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300")}>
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

        {isSuperAdmin && (
          <ScheduleBulkActions disabled={isPending || !selectedUser} onSetFridaysWfh={onSetFridaysWfh} onResetMonth={onResetMonth} />
        )}
      </div>
    </div>
  );
}
