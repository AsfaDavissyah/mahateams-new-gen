"use client";

import { CheckCircle2, ClipboardList, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { TableCard } from "@/components/shared/card/table-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AttachmentViewer } from "@/components/widgets/attachment-viewer";
import { formatDate } from "@/lib/calendar/dates";
import { reviewCorrectionAction } from "../actions";
import {
  type CorrectionItem,
  type CurrentApprover,
  getApprovalScope,
  statusColor,
  statusLabel,
} from "../../_components/approvals-helpers";
import { CorrectionDetailDialog, SortableHead } from "../../_components/approval-detail-dialogs";

export function CorrectionsPendingTable({
  items,
  currentUser,
  onSort,
}: {
  items: CorrectionItem[];
  currentUser: CurrentApprover;
  onSort: (field: string) => void;
}) {
  return (
    <TableCard
      title={`Pending Attendance Corrections (${items.length})`}
      description="List of past attendance correction requests awaiting your review."
      icon={ClipboardList}
    >
      <div className="overflow-x-auto min-w-0 w-full max-w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHead label="Name / Email" onClick={() => onSort("name")} />
              <SortableHead label="Attendance Date" onClick={() => onSort("date")} />
              <SortableHead label="Status Adjustment" onClick={() => onSort("newStatus")} />
              <TableHead>Correction Reason</TableHead>
              <TableHead>Attachment</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="p-0">
                  <EmptyState title="No pending attendance corrections at this time." />
                </TableCell>
              </TableRow>
            ) : (
              items.map((corr) => {
                const { activePlacement, activeStudioName, isRequiresSuperAdmin, isReviewableByAdmin } =
                  getApprovalScope(corr.requestedById, corr.requestedBy, currentUser);

                return (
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
                    <TableCell className="max-w-[200px] truncate text-xs" title={corr.reason}>{corr.reason}</TableCell>
                    <TableCell><AttachmentViewer url={corr.attachmentUrl} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 items-center">
                        <CorrectionDetailDialog corr={corr} placementStudioName={activePlacement?.studio?.name} />
                        {isRequiresSuperAdmin ? (
                          <Badge variant="outline" className="h-8 inline-flex items-center text-xs font-semibold px-2.5 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/60 shadow-xs">
                            Awaiting Super Admin
                          </Badge>
                        ) : isReviewableByAdmin ? (
                          <>
                            <form action={reviewCorrectionAction} method="POST">
                              <input type="hidden" name="correctionId" value={corr.id} />
                              <input type="hidden" name="action" value="APPROVE" />
                              <SubmitButton size="sm" icon={<CheckCircle2 className="size-3" />} loadingText="Approving..." className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] h-8 cursor-pointer">
                                Approve
                              </SubmitButton>
                            </form>
                            <form action={reviewCorrectionAction} method="POST">
                              <input type="hidden" name="correctionId" value={corr.id} />
                              <input type="hidden" name="action" value="REJECT" />
                              <SubmitButton size="sm" variant="destructive" icon={<XCircle className="size-3" />} loadingText="Rejecting..." className="text-[11px] h-8 cursor-pointer">
                                Reject
                              </SubmitButton>
                            </form>
                          </>
                        ) : (
                          <Badge variant="outline" className="h-8 inline-flex items-center text-xs font-semibold px-2.5 bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 shadow-xs">
                            Placed at {activeStudioName} — Reviewable by {activeStudioName} Admin
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </TableCard>
  );
}
