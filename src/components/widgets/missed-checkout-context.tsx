import { Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MissedCheckoutPromptData } from "@/lib/attendance/missed-checkout";

export function MissedCheckoutContext({
  missedRecord,
  minHoursLabel,
}: {
  missedRecord: MissedCheckoutPromptData;
  minHoursLabel: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-3 text-xs">
      <div>
        <p className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Attendance Date</p>
        <p className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{missedRecord.dateLabel}</p>
      </div>
      <div>
        <p className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Mode &amp; Status</p>
        <div className="flex items-center gap-1 mt-0.5">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{missedRecord.workMode}</Badge>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{missedRecord.status}</Badge>
        </div>
      </div>
      <div>
        <p className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Actual Check-in</p>
        <p className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums flex items-center gap-1">
          <Clock3 className="size-3 text-zinc-400" />
          {missedRecord.checkInTime}
        </p>
      </div>
      <div>
        <p className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Required Work Hours</p>
        <p className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">Min {minHoursLabel} hours</p>
      </div>
    </div>
  );
}
