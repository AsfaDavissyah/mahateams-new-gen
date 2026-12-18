"use client";

import Link from "next/link";
import { ClipboardCheck, FileText } from "lucide-react";
import { SectionCard } from "@/components/shared/card/section-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/infra/utils";

export function ApprovalsSummaryCard({
  pendingRequestsCount,
  pendingCorrectionsCount,
}: {
  pendingRequestsCount: number;
  pendingCorrectionsCount: number;
}) {
  const activeItems = [
    {
      key: "requests",
      title: "Member Requests & Sick Leave",
      description: "Leave, Sick & Dispensation requests awaiting your review",
      count: pendingRequestsCount,
      href: "/admin/requests",
      ctaLabel: "Review Requests →",
      icon: FileText,
      iconWrapClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
      badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-900",
    },
    {
      key: "corrections",
      title: "Attendance Corrections",
      description: "Check-in and check-out time adjustment submissions",
      count: pendingCorrectionsCount,
      href: "/admin/corrections",
      ctaLabel: "Review Corrections →",
      icon: ClipboardCheck,
      iconWrapClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
      badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-900",
    },
  ].filter((item) => item.count > 0);

  if (activeItems.length === 0) {
    return null;
  }

  const totalPending = activeItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <SectionCard
      icon={ClipboardCheck}
      title="Studio Approvals Summary Today"
      description="Daily summary of pending member leave/sick requests and attendance corrections."
      action={
        <Badge variant="outline" className="text-[11px] font-bold tabular-nums border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
          {totalPending} Pending
        </Badge>
      }
    >
      <div className={activeItems.length > 1 ? "grid gap-3 grid-cols-1 lg:grid-cols-2" : "grid gap-3 grid-cols-1"}>
        {activeItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className="rounded-xl border border-zinc-200/60 dark:border-zinc-800/60 bg-background/60 p-4 flex flex-col justify-between gap-4 transition-colors hover:bg-muted/40"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={cn("size-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5", item.iconWrapClass)}>
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border/60 gap-2">
                <Badge variant="outline" className={cn("text-[10px] font-bold tabular-nums px-2.5 py-0.5 shrink-0", item.badgeClass)}>
                  {item.count} Pending
                </Badge>
                <Link
                  href={item.href}
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "h-8 text-xs font-semibold px-3.5 shrink-0",
                  )}
                >
                  {item.ctaLabel}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
