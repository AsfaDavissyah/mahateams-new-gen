"use client";

import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/infra/utils";
import {
  type AdminDashboardData,
  formatTime,
  statusColor,
  statusLabel,
} from "./admin-dashboard-types";

type AttendanceRow = AdminDashboardData["recentAttendance"][number];

const MEDAL_BADGE: Record<number, string> = {
  1: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  2: "bg-zinc-200/80 text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
  3: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
};

export function StudioCheckInRankCard({
  studioName,
  records,
}: {
  studioName?: string | null;
  records: AttendanceRow[];
}) {
  const { rankedRows, checkedInCount } = useMemo(() => {
    const checkedIn = records
      .filter((r) => r.checkInAt !== null)
      .sort((a, b) => {
        const diff = new Date(a.checkInAt!).getTime() - new Date(b.checkInAt!).getTime();
        return diff !== 0 ? diff : a.user.name.localeCompare(b.user.name);
      });

    const rows = checkedIn.slice(0, 6).map((item, idx) => ({ item, rank: idx + 1 }));
    return { rankedRows: rows, checkedInCount: checkedIn.length };
  }, [records]);

  return (
    <Card className="shadow-none flex-1 min-h-[260px] flex flex-col gap-0 py-0">
      <CardHeader className="py-4 shrink-0 border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="size-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <span className="truncate">Today&apos;s Check-in Rank</span>
        </CardTitle>
        <CardDescription className="text-xs">
          {studioName ? `Top 6 earliest arrivals in ${studioName} today` : "Top 6 earliest studio arrivals today"}
        </CardDescription>
        <CardAction>
          <Badge variant="outline" className="text-[11px] font-bold tabular-nums shrink-0">
            {checkedInCount} Checked-in
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="p-0 flex-1 min-h-0 lg:relative">
        <div className="max-h-[340px] lg:max-h-none lg:absolute lg:inset-0 overflow-y-auto divide-y divide-border/60">
          {rankedRows.length === 0 ? (
            <div className="flex h-full min-h-[160px] items-center justify-center px-4 py-8 text-center text-xs text-muted-foreground">
              No studio member has checked in today yet.
            </div>
          ) : (
            rankedRows.map(({ item, rank }) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                      {item.user.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[9px] font-bold uppercase px-1.5 py-0 h-4",
                          item.workMode === "WFH"
                            ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                            : "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
                        )}
                      >
                        {item.workMode}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={cn("text-[9px] font-semibold px-1.5 py-0 h-4", statusColor[item.status])}
                      >
                        {statusLabel[item.status] ?? item.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-mono font-semibold tabular-nums text-foreground block">
                    {formatTime(item.checkInAt)}
                  </span>
                  {item.checkOutAt && (
                    <span className="text-[10px] font-mono tabular-nums text-muted-foreground block">
                      Out {formatTime(item.checkOutAt)}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
