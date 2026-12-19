import Link from "next/link";
import { ArrowUpRight, History } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ProfileRecentAttendanceItem } from "@/data/profile";
import { isMissedCheckout, MISSED_CHECKOUT_LABEL } from "@/lib/attendance/missed-checkout";
import { getCalendarStatusToken, WORK_MODE_TOKENS } from "@/lib/calendar/calendar-tokens";
import { formatDate } from "@/lib/calendar/dates";
import { cn } from "@/lib/infra/utils";

function formatClock(iso: string | null): string {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function ProfileRecentActivityCard({
  records,
  showHistoryLink,
}: {
  records: ProfileRecentAttendanceItem[];
  showHistoryLink: boolean;
}) {
  return (
    <Card className="shadow-none gap-0 py-0">
      <CardHeader className="py-4 border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="size-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <span>Recent Activity</span>
        </CardTitle>
        <CardDescription className="text-xs">Latest 5 attendance logs</CardDescription>
        {showHistoryLink && (
          <CardAction>
            <Link
              href="/member/riwayat"
              title="Open Attendance History"
              aria-label="Open Attendance History"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              <ArrowUpRight className="size-4" />
            </Link>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {records.length === 0 ? (
          <EmptyState title="No recent attendance activity yet." />
        ) : (
          <div className="divide-y divide-border/60">
            {records.slice(0, 5).map((item) => {
              const statusToken = getCalendarStatusToken(item.status);
              const modeToken = item.workMode === "WFH" ? WORK_MODE_TOKENS.WFH : WORK_MODE_TOKENS.WFO;
              const missedOut = isMissedCheckout(item);

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0 flex flex-col gap-1">
                    <span className="text-xs sm:text-sm font-semibold text-foreground tabular-nums">
                      {formatDate(item.attendanceDate, true)}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="outline"
                        className={cn("text-[9px] font-bold uppercase px-1.5 py-0 h-4", modeToken.badgeClass)}
                      >
                        {modeToken.label}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn("text-[9px] font-semibold px-1.5 py-0 h-4", statusToken.badgeClass)}
                      >
                        {statusToken.label}
                      </Badge>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-mono font-semibold tabular-nums text-foreground block">
                      {formatClock(item.checkInAt)}
                    </span>
                    {missedOut ? (
                      <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 block">
                        {MISSED_CHECKOUT_LABEL}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono tabular-nums text-muted-foreground block">
                        Out {formatClock(item.checkOutAt)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
