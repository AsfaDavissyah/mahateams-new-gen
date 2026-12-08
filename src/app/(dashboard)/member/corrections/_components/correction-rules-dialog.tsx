"use client";

import { ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  rulesContent?: string;
  maxCorrectionDays: number;
};

/** Rules & Info modal trigger explaining attendance correction requirements. */
export function CorrectionRulesDialog({ rulesContent, maxCorrectionDays }: Props) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            type="button"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer shrink-0 shadow-none ml-auto"
          >
            <span>Rules &amp; Info</span>
            <ChevronRight className="size-3.5 text-zinc-500" />
          </button>
        }
      />
      <DialogContent className="sm:max-w-md border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
        <DialogHeader>
          <DialogTitle>Attendance Correction Rules</DialogTitle>
          <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-450">
            Regulations for submitting past attendance corrections:
          </DialogDescription>
        </DialogHeader>
        {rulesContent ? (
          <div
            className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400"
            dangerouslySetInnerHTML={{ __html: rulesContent }}
          />
        ) : (
          <div className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            <div>
              <h4 className="font-bold text-zinc-900 dark:text-zinc-200">1. Correction Date Range</h4>
              <p className="mt-0.5">
                Attendance corrections are allowed for dates ranging from <b>Today (H-0) up to {maxCorrectionDays} days ago</b>. Dates outside the {maxCorrectionDays}-day range cannot be selected.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-zinc-900 dark:text-zinc-200">2. Estimated Check-in/out Time</h4>
              <p className="mt-0.5">
                If correcting your status to physical presence (On Time or Late) or WFH, you must provide the proposed check-in and check-out times so the system can calculate attendance accurately.
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
