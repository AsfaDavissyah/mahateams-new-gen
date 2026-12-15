"use client";

import { ArrowUpDown, Check, Milestone, Pencil, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCard } from "@/components/shared/card/table-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { formatDate } from "@/lib/calendar/dates";
import { cn } from "@/lib/infra/utils";
import {
  PLACEMENT_STATUS_COLOR,
  PLACEMENT_STATUS_LABEL,
  type Placement,
} from "./placement-types";

type Props = {
  placements: Placement[];
  isPending: boolean;
  pendingAction: { id: string; status: "COMPLETED" | "CANCELLED" } | null;
  onSort: (field: string) => void;
  onEdit: (placement: Placement) => void;
  onUpdateStatus: (id: string, status: "COMPLETED" | "CANCELLED") => void;
};

const sortBtnClass =
  "flex items-center gap-1.5 cursor-pointer select-none hover:text-zinc-950 dark:hover:text-zinc-50";

/** Table card displaying filtered and sorted studio placement records. */
export function PlacementsTableCard({
  placements,
  isPending,
  pendingAction,
  onSort,
  onEdit,
  onUpdateStatus,
}: Props) {
  return (
    <TableCard
      title={`Staff/Intern Placement List (${placements.length})`}
      description="Temporary physical studio assignment history for member WFO GPS presence validation."
      icon={Milestone}
    >
      <DataTable<Placement>
        data={placements}
        rowKey={(p) => p.id}
        emptyTitle="No placement data found."
        columns={[
          {
            header: (
              <button type="button" onClick={() => onSort("userName")} className={sortBtnClass}>
                Member <ArrowUpDown className="size-3.5 text-zinc-400" />
              </button>
            ),
            cell: (p) => (
              <div className="flex flex-col">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs">{p.user.name}</span>
                <span className="text-[10px] text-zinc-500">{p.user.email}</span>
              </div>
            ),
          },
          {
            header: (
              <button type="button" onClick={() => onSort("studio")} className={sortBtnClass}>
                Assigned Placement Studio <ArrowUpDown className="size-3.5 text-zinc-400" />
              </button>
            ),
            className: "font-medium text-xs text-zinc-800 dark:text-zinc-200",
            cell: (p) => p.studio.name,
          },
          {
            header: (
              <button type="button" onClick={() => onSort("startDate")} className={sortBtnClass}>
                Start Date <ArrowUpDown className="size-3.5 text-zinc-400" />
              </button>
            ),
            className: "text-xs font-mono",
            cell: (p) => formatDate(p.startDate),
          },
          {
            header: (
              <button type="button" onClick={() => onSort("endDate")} className={sortBtnClass}>
                End Date <ArrowUpDown className="size-3.5 text-zinc-400" />
              </button>
            ),
            className: "text-xs font-mono",
            cell: (p) =>
              p.endDate ? formatDate(p.endDate) : <span className="text-zinc-400 italic text-[11px]">Ongoing</span>,
          },
          {
            header: "Notes / Reason",
            className: "max-w-[200px] truncate text-xs",
            cell: (p) => <span title={p.reason || "-"}>{p.reason || "-"}</span>,
          },
          {
            header: (
              <button type="button" onClick={() => onSort("status")} className={sortBtnClass}>
                Status <ArrowUpDown className="size-3.5 text-zinc-400" />
              </button>
            ),
            cell: (p) => (
              <Badge variant="outline" className={cn("text-[10px] shadow-none font-semibold", PLACEMENT_STATUS_COLOR[p.status])}>
                {PLACEMENT_STATUS_LABEL[p.status]}
              </Badge>
            ),
          },
          {
            header: "Action",
            headClassName: "text-right",
            className: "text-right",
            cell: (p) =>
              p.status === "ACTIVE" ? (
                <div className="flex justify-end gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => onEdit(p)}
                    className="text-[11px] h-8 px-2 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shadow-none"
                  >
                    <Pencil className="size-3 mr-1 text-zinc-500" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => onUpdateStatus(p.id, "COMPLETED")}
                    className="text-[11px] h-8 px-2 border-zinc-200 dark:border-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:text-emerald-600 cursor-pointer shadow-none"
                  >
                    {isPending && pendingAction?.id === p.id && pendingAction.status === "COMPLETED" ? (
                      <LoadingSpinner size={12} className="mr-1" />
                    ) : (
                      <Check className="size-3 mr-1" />
                    )}
                    Complete
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => onUpdateStatus(p.id, "CANCELLED")}
                    className="text-[11px] h-8 px-2 border-zinc-200 dark:border-zinc-800 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-650 cursor-pointer shadow-none"
                  >
                    {isPending && pendingAction?.id === p.id && pendingAction.status === "CANCELLED" ? (
                      <LoadingSpinner size={12} className="mr-1" />
                    ) : (
                      <X className="size-3 mr-1" />
                    )}
                    Cancel
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-zinc-400 italic font-mono">{PLACEMENT_STATUS_LABEL[p.status]}</span>
              ),
          },
        ] satisfies DataTableColumn<Placement>[]}
      />
    </TableCard>
  );
}
