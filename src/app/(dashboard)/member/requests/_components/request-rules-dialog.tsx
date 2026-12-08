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

/** Rules & Info modal trigger explaining leave, sick, WFH, and dispensation rules. */
export function RequestRulesDialog({ rulesContent }: { rulesContent?: string }) {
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
          <DialogTitle>Leave &amp; Sick Request Rules</DialogTitle>
          <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
            Regulations for submitting absences and special statuses:
          </DialogDescription>
        </DialogHeader>
        {rulesContent ? (
          <div
            className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-650 dark:text-zinc-450"
            dangerouslySetInnerHTML={{ __html: rulesContent }}
          />
        ) : (
          <div className="rules-rich-editor space-y-3 text-xs leading-relaxed text-zinc-650 dark:text-zinc-450">
            <div>
              <h4 className="font-bold text-zinc-900 dark:text-zinc-200">1. Sick Leave (SICK)</h4>
              <p className="mt-0.5">
                Must be submitted on the day of the absence (Today / H-0) with a supporting document. An approved sick request does not create workday debt.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-zinc-900 dark:text-zinc-200">2. Annual Leave (LEAVE) &amp; Others</h4>
              <p className="mt-0.5">
                Must be submitted at least <b>1 day in advance (H-1)</b>. Interns are not eligible for annual leave balance.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-zinc-900 dark:text-zinc-200">3. Work From Home (WFH)</h4>
              <p className="mt-0.5">
                Only applicable to Team members (Interns are not allowed to WFH) and requires Super Admin approval.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-zinc-900 dark:text-zinc-200">4. Official Dispensation (DISPENSATION)</h4>
              <p className="mt-0.5">
                Used for official company assignments, external client visits, or official duties outside the studio. Can be submitted on the same day (H-0) or in advance, and does not deduct annual leave balance.
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950/50 p-2.5 border border-zinc-100 dark:border-zinc-800/80">
              <h4 className="font-bold text-blue-700 dark:text-blue-400">Sick Mid-Work (Early Leave)</h4>
              <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                If you check in and subsequently fall ill during the workday, you may go home without needing to compensate for the remaining hours (considered a full work day). If you remain unwell the next day, you must submit a formal sick request via this form.
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
