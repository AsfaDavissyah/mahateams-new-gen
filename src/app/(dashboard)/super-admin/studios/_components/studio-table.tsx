"use client";

import { ArrowUpDown, Building2, Edit2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCard } from "@/components/shared/card/table-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { cn } from "@/lib/infra/utils";
import { WEEKDAYS, type Studio } from "./studio-types";

export function StudioTable({
  studios,
  isPending,
  pendingAction,
  onSort,
  onToggleActive,
  onEdit,
  onDelete,
}: {
  studios: Studio[];
  isPending: boolean;
  pendingAction: { id: string; kind: "toggle" | "delete" } | null;
  onSort: (field: string) => void;
  onToggleActive: (id: string, nextActive: boolean) => void;
  onEdit: (studio: Studio) => void;
  onDelete: (studio: Studio) => void;
}) {
  const sortHeader = (field: string, label: string) => (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="flex items-center gap-1 cursor-pointer select-none hover:text-zinc-950 dark:hover:text-zinc-50"
    >
      {label} <ArrowUpDown className="size-3 text-zinc-400" />
    </button>
  );

  return (
    <TableCard
      title="Branch Studio List"
      description="Active physical branch studios for GPS geofence presence validation."
      icon={Building2}
    >
      <DataTable<Studio>
        data={studios}
        rowKey={(s) => s.id}
        emptyTitle="No studio data found."
        columns={[
          { header: sortHeader("name", "Studio Name"), className: "font-semibold text-zinc-900 dark:text-zinc-100", cell: (s) => s.name },
          { header: sortHeader("slug", "Slug"), className: "font-mono text-xs", cell: (s) => s.slug },
          { header: sortHeader("address", "Address & Location"), className: "max-w-[200px] truncate", cell: (s) => <span title={s.address || "-"}>{s.address || "-"}</span> },
          {
            header: sortHeader("geofence", "Geofence Coordinates"),
            cell: (s) =>
              s.latitude !== null && s.longitude !== null ? (
                <span className="text-xs font-mono">{s.latitude.toFixed(6)}, {s.longitude.toFixed(6)}</span>
              ) : (
                <Badge variant="outline" className="text-zinc-500 font-normal">Not Set</Badge>
              ),
          },
          { header: sortHeader("radius", "Radius"), className: "text-xs font-mono", cell: (s) => `${s.radiusMeters} meters` },
          { header: sortHeader("weekStart", "Start Day"), className: "text-xs", cell: (s) => WEEKDAYS.find((wd) => wd.value === s.weekStartDay)?.label || "Monday" },
          {
            header: sortHeader("isActive", "Status"),
            cell: (s) => (
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => onToggleActive(s.id, !s.isActive)}
                className={cn(
                  "text-[10px] font-bold px-2 py-0.5 h-6 rounded-full shadow-none transition-all",
                  s.isActive
                    ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-800"
                )}
              >
                {isPending && pendingAction?.id === s.id && pendingAction.kind === "toggle" ? (
                  <LoadingSpinner size={12} className="mr-1" />
                ) : null}
                {s.isActive ? "Active" : "Inactive"}
              </Button>
            ),
          },
          {
            header: "Action",
            headClassName: "text-right",
            className: "text-right",
            cell: (s) => (
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(s)} className="h-8 w-8 p-0" title="Edit studio">
                  <Edit2 className="size-3.5 text-zinc-500 hover:text-zinc-900" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => onDelete(s)}
                  className="h-8 w-8 p-0 text-red-650 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/20"
                  title="Delete studio"
                >
                  {isPending && pendingAction?.id === s.id && pendingAction.kind === "delete" ? (
                    <LoadingSpinner size={14} />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                </Button>
              </div>
            ),
          },
        ] satisfies DataTableColumn<Studio>[]}
      />
    </TableCard>
  );
}
