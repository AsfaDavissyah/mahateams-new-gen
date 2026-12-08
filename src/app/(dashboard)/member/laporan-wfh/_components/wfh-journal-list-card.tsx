"use client";

import { ChevronLeft, ChevronRight, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCard } from "@/components/shared/card/table-card";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import type { WfhRecord } from "./wfh-helpers";
import { WfhJournalItem } from "./wfh-journal-item";

type Props = {
  monthLabel: string;
  totalFiltered: number;
  paginatedRecords: WfhRecord[];
  page: number;
  pageSize: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onEdit: (record: WfhRecord) => void;
  onDelete: (id: string) => void;
};

/** Card listing paginated member WFO/WFH work journal entries. */
export function WfhJournalListCard({
  monthLabel,
  totalFiltered,
  paginatedRecords,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onEdit,
  onDelete,
}: Props) {
  return (
    <TableCard
      title={`WFO & WFH Work Journal (${monthLabel})`}
      description={`Found ${totalFiltered} attendance & journal records.`}
      icon={Home}
    >
      {totalFiltered === 0 ? (
        <EmptyState title="No attendance history found for this filter." />
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {paginatedRecords.map((record) => (
            <WfhJournalItem key={record.id} record={record} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      )}

      {totalFiltered > pageSize && (
        <div className="flex items-center justify-between p-4 border-t border-zinc-100 dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, totalFiltered)} of {totalFiltered} entries
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className="h-8 px-3 text-xs"
            >
              <ChevronLeft className="size-3.5 mr-1" /> Prev
            </Button>
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 px-1">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-8 px-3 text-xs"
            >
              Next <ChevronRight className="size-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </TableCard>
  );
}
