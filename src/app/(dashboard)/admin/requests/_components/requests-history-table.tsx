"use client";

import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { TableCard } from "@/components/shared/card/table-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AttachmentViewer } from "@/components/widgets/attachment-viewer";
import { formatDate } from "@/lib/calendar/dates";
import { deleteRequestAction } from "../actions";
import {
  type CurrentApprover,
  type RequestItem,
  requestStatusColor,
  requestStatusLabel,
  requestTypeColor,
  requestTypeLabel,
} from "../../_components/approvals-helpers";
import {
  ApprovalHistoryToolbar,
  type HistoryFilterState,
} from "../../_components/approval-history-toolbar";
import { RequestDetailDialog, SortableHead } from "../../_components/approval-detail-dialogs";

const REQUEST_HISTORY_STATUS_OPTIONS = [
  { value: "ALL", label: "All Status" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function RequestsHistoryTable({
  items,
  currentUser,
  onSort,
  filters,
  onFiltersChange,
}: {
  items: RequestItem[];
  currentUser: CurrentApprover;
  onSort: (field: string) => void;
  filters: HistoryFilterState;
  onFiltersChange: (next: HistoryFilterState) => void;
}) {
  return (
    <TableCard
      title={`Leave Request Approval History (${items.length})`}
      description="List of leave requests that have been approved, rejected, or cancelled."
      icon={FileText}
    >
      <ApprovalHistoryToolbar
        filters={filters}
        onFiltersChange={onFiltersChange}
        statusOptions={REQUEST_HISTORY_STATUS_OPTIONS}
      />
      <div className="overflow-x-auto min-w-0 w-full max-w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHead label="Name / Email" onClick={() => onSort("name")} />
              <SortableHead label="Type" onClick={() => onSort("type")} />
              <SortableHead label="Start Date" onClick={() => onSort("startDate")} />
              <SortableHead label="End Date" onClick={() => onSort("endDate")} />
              <TableHead>Reason / Note</TableHead>
              <TableHead>Attachment</TableHead>
              <SortableHead label="Status" onClick={() => onSort("status")} />
              <SortableHead label="Reviewed By" onClick={() => onSort("reviewer")} />
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="p-0">
                  <EmptyState title="No leave request history found." />
                </TableCell>
              </TableRow>
            ) : (
              items.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100">{req.user.name}</div>
                    <div className="text-[10px] text-zinc-500">{req.user.email}</div>
                    {req.user.defaultStudio?.name && (
                      <Badge variant="outline" className="text-[9px] scale-90 origin-left border-zinc-200 mt-0.5">
                        {req.user.defaultStudio.name}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={`text-xs font-semibold px-2.5 py-0.5 ${requestTypeColor[req.type]}`}>
                      {requestTypeLabel[req.type] ?? req.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono">{formatDate(req.startDate)}</TableCell>
                  <TableCell className="text-xs font-mono">{formatDate(req.endDate)}</TableCell>
                  <TableCell className="max-w-[150px] truncate text-xs" title={req.reason}>{req.reason}</TableCell>
                  <TableCell><AttachmentViewer url={req.attachmentUrl} /></TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-[10px] ${requestStatusColor[req.status]}`}>
                      {requestStatusLabel[req.status] ?? req.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-550 dark:text-zinc-400">{req.reviewer?.name ?? "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <RequestDetailDialog req={req} isHistory />
                      {currentUser.role === "SUPER_ADMIN" && (
                        <form
                          action={deleteRequestAction}
                          method="POST"
                          onSubmit={(e) => {
                            if (!confirm("Are you sure you want to permanently delete this request record and restore its attendance effects?")) {
                              e.preventDefault();
                            }
                          }}
                        >
                          <input type="hidden" name="requestId" value={req.id} />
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
