"use client";

import { useState } from "react";
import { Home, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function ScheduleBulkActions({
  disabled,
  onSetFridaysWfh,
  onResetMonth,
}: {
  disabled: boolean;
  onSetFridaysWfh: () => void;
  onResetMonth: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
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
            onClick={() => { setOpen(false); onSetFridaysWfh(); }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            <Home className="size-3.5 text-blue-500" />
            <span>Set All Fridays to WFH</span>
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); onResetMonth(); }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            <span>Reset Month to Default</span>
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
