"use client";

import { ArrowUpDown, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableHead } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { AttachmentViewer } from "@/components/widgets/attachment-viewer";
import { formatDate } from "@/lib/calendar/dates";
import {
  type CorrectionItem,
  type RequestItem,
  requestStatusColor,
  requestStatusLabel,
  requestTypeLabel,
  statusColor,
  statusLabel,
} from "./approvals-helpers";

export function SortableHead({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <TableHead onClick={onClick} className="cursor-pointer select-none hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
      <div className="flex items-center gap-1">
        {label} <ArrowUpDown className="size-3 text-zinc-400" />
      </div>
    </TableHead>
  );
}

const detailsBtn = (
  <Button
    variant="outline"
    size="sm"
    className="h-8 px-2 text-xs border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer"
  >
    <Eye className="size-3 mr-1" aria-hidden="true" />
    Details
  </Button>
);

export function RequestDetailDialog({
  req,
  isHistory = false,
  placementStudioName,
}: {
  req: RequestItem;
  isHistory?: boolean;
  placementStudioName?: string | null;
}) {
  return (
    <Dialog>
      <DialogTrigger render={detailsBtn} />
      <DialogContent className="max-w-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-sans">
        <DialogHeader>
          <DialogTitle>{isHistory ? "Leave Request Details (History)" : "Leave Request Details"}</DialogTitle>
          <DialogDescription>Submitted by {req.user.name} ({req.user.email})</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2 text-sm text-zinc-700 dark:text-zinc-300">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-zinc-400">Request Type</p>
              <p className="mt-1 font-semibold">{requestTypeLabel[req.type] ?? req.type}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-400">Home Studio</p>
              <p className="mt-1">{req.user.defaultStudio?.name ?? "-"}</p>
            </div>
          </div>
          {!isHistory && placementStudioName && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">Current Active Placement</p>
              <p className="mt-1 font-semibold text-amber-600 dark:text-amber-400">Placed at {placementStudioName}</p>
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-zinc-400">Absence Period</p>
            <p className="mt-1 font-medium">{formatDate(req.startDate)} to {formatDate(req.endDate)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-400">Full Reason</p>
            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-zinc-850 dark:text-zinc-200">{req.reason}</p>
          </div>
          {req.attachmentUrl && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">Attachment</p>
              <div className="mt-1"><AttachmentViewer url={req.attachmentUrl} /></div>
            </div>
          )}
          {isHistory && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">Request Status</p>
              <Badge className={`mt-1 ${requestStatusColor[req.status]}`}>{requestStatusLabel[req.status] ?? req.status}</Badge>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function CorrectionDetailDialog({
  corr,
  isHistory = false,
  placementStudioName,
}: {
  corr: CorrectionItem;
  isHistory?: boolean;
  placementStudioName?: string | null;
}) {
  return (
    <Dialog>
      <DialogTrigger render={detailsBtn} />
      <DialogContent className="max-w-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-sans">
        <DialogHeader>
          <DialogTitle>{isHistory ? "Correction Reason Details (History)" : "Correction Reason Details"}</DialogTitle>
          <DialogDescription>Submitted by {corr.requestedBy.name} ({corr.requestedBy.email})</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2 text-sm text-zinc-700 dark:text-zinc-300">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-zinc-400">Attendance Date</p>
              <p className="mt-1 font-semibold">{formatDate(corr.attendanceRecord?.attendanceDate)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-400">Home Studio</p>
              <p className="mt-1">{corr.requestedBy.defaultStudio?.name ?? "-"}</p>
            </div>
          </div>
          {!isHistory && placementStudioName && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">Current Active Placement</p>
              <p className="mt-1 font-semibold text-amber-600 dark:text-amber-400">Placed at {placementStudioName}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-zinc-400">Previous Status</p>
              <Badge variant="secondary" className={`text-xs font-semibold px-2.5 py-0.5 ${corr.previousStatus ? statusColor[corr.previousStatus] : "mt-1"}`}>
                {corr.previousStatus ? (statusLabel[corr.previousStatus] ?? corr.previousStatus) : "-"}
              </Badge>
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-400">New Status</p>
              <Badge variant="secondary" className={`text-xs font-semibold px-2.5 py-0.5 ${corr.newStatus ? statusColor[corr.newStatus] : "mt-1"}`}>
                {corr.newStatus ? (statusLabel[corr.newStatus] ?? corr.newStatus) : "-"}
              </Badge>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-zinc-400">New Check-In Time</p>
              <p className="mt-1 font-medium">{corr.proposedCheckInTime || "-"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-400">New Check-Out Time</p>
              <p className="mt-1 font-medium">{corr.proposedCheckOutTime || "-"}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-400">Full Reason</p>
            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-zinc-850 dark:text-zinc-200">{corr.reason}</p>
          </div>
          {corr.wfhPlan && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">WFH Work Plan</p>
              <p className="mt-1 whitespace-pre-wrap rounded-md bg-zinc-50 dark:bg-zinc-900/50 p-2.5 border border-zinc-100 dark:border-zinc-800 text-xs">{corr.wfhPlan}</p>
            </div>
          )}
          {corr.wfhReport && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">
                {corr.newStatus === "WFH" ? "WFH Work Report" : "WFO Work Journal"}
              </p>
              <p className="mt-1 whitespace-pre-wrap rounded-md bg-zinc-50 dark:bg-zinc-900/50 p-2.5 border border-zinc-100 dark:border-zinc-800 text-xs">{corr.wfhReport}</p>
            </div>
          )}
          {corr.attachmentUrl && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">Attachment</p>
              <div className="mt-1"><AttachmentViewer url={corr.attachmentUrl} /></div>
            </div>
          )}
          {isHistory && (
            <div>
              <p className="text-xs font-semibold text-zinc-400">Request Status</p>
              <Badge className={`mt-1 ${requestStatusColor[corr.status]}`}>{requestStatusLabel[corr.status] ?? corr.status}</Badge>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
