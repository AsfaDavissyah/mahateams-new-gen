"use client";

import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { TableCard } from "@/components/shared/card/table-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AttachmentViewer } from "@/components/widgets/attachment-viewer";
import { formatDate } from "@/lib/calendar/dates";
import { deleteCorrectionAction } from "../actions";
import {
  type CorrectionItem,
  type CurrentApprover,
  requestStatusColor,
  requestStatusLabel,
  statusColor,
  statusLabel,
} from "../../_components/approvals-helpers";
import {
  ApprovalHistoryToolbar,
  type HistoryFilterState,
} from "../../_components/approval-history-toolbar";
import { CorrectionDetailDialog, SortableHead } from "../../_components/approval-detail-dialogs";

const CORRECTION_HISTORY_STATUS_OPTIONS = [
  { value: "ALL", label: "All Status" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export function CorrectionsHistoryTable({
  items,
  currentUser,
  onSort,
  filters,
  onFiltersChange,
}: {
  items: CorrectionItem[];
  currentUser: CurrentApprover;
  onSort: (field: string) => void;
  filters: HistoryFilterState;
  onFiltersChange: (next: HistoryFilterState) => void;
}) {
  return (
    <TableCard
      title={`Attendance Correction History (${items.length})`}
      description="List of processed attendance correction requests."
      icon={FileText}
    >
      <ApprovalHistoryToolbar
        filters={filters}
        onFiltersChange={onFiltersChange}
        statusOptions={CORRECTION_HISTORY_STATUS_OPTIONS}
      />
      <div className="overflow-x-auto min-w-0 w-full max-w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHead label="Name / Email" onClick={() => onSort("name")} />
              <SortableHead label="Attendance Date" onClick={() => onSort("date")} />
              <SortableHead label="Status Adjustment" onClick={() => onSort("newStatus")} />
              <TableHead>Correction Reason</TableHead>
              <TableHead>Attachment</TableHead>
              <SortableHead label="Status" onClick={() => onSort("status")} />
              <SortableHead label="Reviewed By" onClick={() => onSort("reviewer")} />
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="p-0">
                  <EmptyState title="No correction history found." />
                </TableCell>
              </TableRow>
            ) : (
              items.map((corr) => (
                <TableRow key={corr.id}>
                  <TableCell>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">{corr.requestedBy.name}</div>
                    <div className="text-[10px] text-zinc-500">{corr.requestedBy.email}</div>
                    {corr.requestedBy.defaultStudio?.name && (
                      <Badge variant="outline" className="text-[9px] scale-90 origin-left border-zinc-200 mt-0.5">
                        {corr.requestedBy.defaultStudio.name}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-mono">{formatDate(corr.attendanceRecord?.attendanceDate)}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 items-start">
                      <div className="flex items-center gap-1.5 text-xs">
                        <Badge variant="secondary" className={`text-xs font-semibold px-2.5 py-0.5 ${corr.previousStatus ? statusColor[corr.previousStatus] : ""}`}>
                          {corr.previousStatus ? (statusLabel[corr.previousStatus] ?? corr.previousStatus) : "-"}
                        </Badge>
                        <span className="text-zinc-400 text-xs">➔</span>
                        <Badge variant="secondary" className={`text-xs font-semibold px-2.5 py-0.5 ${corr.newStatus ? statusColor[corr.newStatus] : ""}`}>
                          {corr.newStatus ? (statusLabel[corr.newStatus] ?? corr.newStatus) : "-"}
                        </Badge>
                      </div>
                      {(corr.proposedCheckInTime || corr.proposedCheckOutTime) && (
                        <div className="text-[11px] font-mono font-medium text-zinc-700 dark:text-zinc-300 pl-2.5 mt-0.5">
                          {corr.proposedCheckInTime || "--:--"} - {corr.proposedCheckOutTime || "--:--"}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[150px] truncate text-xs" title={corr.reason}>{corr.reason}</TableCell>
                  <TableCell><AttachmentViewer url={corr.attachmentUrl} /></TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-[10px] ${requestStatusColor[corr.status]}`}>
                      {requestStatusLabel[corr.status] ?? corr.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-550 dark:text-zinc-400">{corr.approvedBy?.name ?? "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <CorrectionDetailDialog corr={corr} isHistory />
                      {currentUser.role === "SUPER_ADMIN" && (
                        <form
                          action={deleteCorrectionAction}
                          method="POST"
                          onSubmit={(e) => {
                            if (!confirm("Are you sure you want to permanently delete this correction and restore previous attendance data?")) {
                              e.preventDefault();
                            }
                          }}
                        >
                          <input type="hidden" name="correctionId" value={corr.id} />
                          <SubmitButton size="sm" variant="ghost" loadingText="Deleting..." className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 h-7 px-2 cursor-pointer">
                            Delete
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </TableCard>
  );
}
