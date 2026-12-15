"use client";

import Link from "next/link";
import { CheckCircle2, ClipboardCheck, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/infra/utils";

export function ApprovalsSummaryCard({
  pendingRequestsCount,
  pendingCorrectionsCount,
}: {
  pendingRequestsCount: number;
  pendingCorrectionsCount: number;
}) {
  const hasAny = pendingRequestsCount > 0 || pendingCorrectionsCount > 0;

  return (
    <Card
      className={cn(
        "rounded-xl transition-all duration-200 overflow-hidden backdrop-blur-xl",
        hasAny
          ? "border border-indigo-500/40 dark:border-indigo-400/40 bg-white/95 dark:bg-zinc-900/95 shadow-sm"
          : "border border-zinc-300 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-900/90 shadow-xs"
      )}
    >
      <CardHeader className="pb-3 border-b border-indigo-500/20 dark:border-indigo-500/20 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-indigo-500/10 dark:from-indigo-950/40 dark:via-purple-950/20 dark:to-indigo-950/40">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base text-zinc-900 dark:text-zinc-50 flex items-center gap-2 font-bold tracking-tight">
            <ClipboardCheck className="size-5 text-indigo-600 dark:text-indigo-400" />
            Studio Approvals Summary Today
          </CardTitle>
          {hasAny && (
            <Badge className="bg-indigo-600 text-white dark:bg-indigo-500 font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
              Action Required Today
            </Badge>
          )}
        </div>
        <CardDescription className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          Daily summary of pending member leave/sick requests and attendance corrections.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4">
        {hasAny ? (
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4 flex flex-col justify-between gap-4 bg-zinc-50/50 dark:bg-zinc-900/50 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/60 transition-all">
              <div className="flex items-start gap-3 min-w-0">
                <div className="size-10 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold shrink-0 mt-0.5">
                  <FileText className="size-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Member Requests & Sick Leave</h4>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">Leave, Sick & Dispensation requests awaiting your review</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-200/60 dark:border-zinc-800/80">
                <Badge className={cn("text-[10px] font-extrabold px-2.5 py-0.5 shadow-xs shrink-0 whitespace-nowrap", pendingRequestsCount > 0 ? "bg-amber-500 text-zinc-950" : "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-0")}>
                  {pendingRequestsCount > 0 ? `${pendingRequestsCount} Pending` : "0 Pending"}
                </Badge>
                <Link
                  href="/admin/requests"
                  className={cn(
                    buttonVariants({ variant: pendingRequestsCount > 0 ? "default" : "outline", size: "sm" }),
                    "h-8 text-xs font-bold px-3.5 cursor-pointer shrink-0 inline-flex items-center justify-center " + (pendingRequestsCount > 0 ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs" : "border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200")
                  )}
                >
                  Review Requests &rarr;
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4 flex flex-col justify-between gap-4 bg-zinc-50/50 dark:bg-zinc-900/50 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/60 transition-all">
              <div className="flex items-start gap-3 min-w-0">
                <div className="size-10 rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold shrink-0 mt-0.5">
                  <ClipboardCheck className="size-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Attendance Corrections</h4>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">Check-in and check-out time adjustment submissions</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-200/60 dark:border-zinc-800/80">
                <Badge className={cn("text-[10px] font-extrabold px-2.5 py-0.5 shadow-xs shrink-0 whitespace-nowrap", pendingCorrectionsCount > 0 ? "bg-indigo-600 text-white" : "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-0")}>
                  {pendingCorrectionsCount > 0 ? `${pendingCorrectionsCount} Pending` : "0 Pending"}
                </Badge>
                <Link
                  href="/admin/corrections"
                  className={cn(
                    buttonVariants({ variant: pendingCorrectionsCount > 0 ? "default" : "outline", size: "sm" }),
                    "h-8 text-xs font-bold px-3.5 cursor-pointer shrink-0 inline-flex items-center justify-center " + (pendingCorrectionsCount > 0 ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs" : "border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200")
                  )}
                >
                  Review Corrections &rarr;
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="size-11 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2.5">
              <CheckCircle2 className="size-6" />
            </div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">All Caught Up!</h4>
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300 mt-0.5">
              No pending member requests or attendance corrections remaining today.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
