"use client";

import { CheckCircle2, ClipboardList, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { TableCard } from "@/components/shared/card/table-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AttachmentViewer } from "@/components/widgets/attachment-viewer";
import { formatDate } from "@/lib/calendar/dates";
import { reviewRequestAction } from "../actions";
import {
  type CurrentApprover,
  type RequestItem,
  getApprovalScope,
  requestTypeColor,
  requestTypeLabel,
} from "../../_components/approvals-helpers";
import { RequestDetailDialog, SortableHead } from "../../_components/approval-detail-dialogs";

export function RequestsPendingTable({
  items,
  currentUser,
  onSort,
}: {
  items: RequestItem[];
  currentUser: CurrentApprover;
  onSort: (field: string) => void;
}) {
  return (
    <TableCard
      title={`Pending Leave Requests (${items.length})`}
      description="List of leave, sick, dispensation, leave exchange, or WFH requests awaiting your review."
      icon={ClipboardList}
    >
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
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="p-0">
                  <EmptyState title="No pending leave requests at this time." />
                </TableCell>
              </TableRow>
            ) : (
              items.map((req) => {
                const { activePlacement, activeStudioName, isRequiresSuperAdmin, isReviewableByAdmin } =
                  getApprovalScope(req.userId, req.user, currentUser);

                return (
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
                    <TableCell className="max-w-[180px] truncate text-xs" title={req.reason}>{req.reason}</TableCell>
                    <TableCell><AttachmentViewer url={req.attachmentUrl} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 items-center">
                        <RequestDetailDialog req={req} placementStudioName={activePlacement?.studio?.name} />
                        {isRequiresSuperAdmin ? (
                          <Badge variant="outline" className="h-8 inline-flex items-center text-xs font-semibold px-2.5 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/60 shadow-xs">
                            Awaiting Super Admin
                          </Badge>
                        ) : isReviewableByAdmin ? (
                          <>
                            <form action={reviewRequestAction} method="POST">
                              <input type="hidden" name="requestId" value={req.id} />
                              <input type="hidden" name="action" value="APPROVE" />
                              <SubmitButton size="sm" icon={<CheckCircle2 className="size-3" />} loadingText="Approving..." className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] h-8 cursor-pointer">
                                Approve
                              </SubmitButton>
                            </form>
                            <form action={reviewRequestAction} method="POST">
                              <input type="hidden" name="requestId" value={req.id} />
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
