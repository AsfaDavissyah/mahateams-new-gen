import { requireUser } from "@/lib/auth/auth";
import {
  getPendingCorrections,
  getHistoryCorrections,
  getDualStudioFilter,
} from "@/data/corrections";
import { CorrectionsApprovalClient } from "./corrections-approval-client";
import { ToastNotificationListener } from "@/components/providers/toast-notification-listener";
import { PageHeader } from "@/components/shared/page-header";

const successMessages: Record<string, string> = {
  approve: "Attendance correction approved successfully.",
  reject: "Attendance correction rejected successfully.",
  deleted: "Attendance correction deleted successfully and attendance effects restored.",
};

const errorMessages: Record<string, string> = {
  "invalid-action": "Invalid correction approval action.",
  "review-failed": "Failed to process attendance correction review.",
  "not-found": "Attendance correction not found.",
};

export default async function AdminCorrectionsApprovalPage() {
  const currentUser = await requireUser();
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const recordUserScope = isSuperAdmin
    ? {}
    : { attendanceRecord: { user: getDualStudioFilter(currentUser.defaultStudioId) } };

  const [corrections, historyCorrections] = await Promise.all([
    getPendingCorrections(recordUserScope),
    getHistoryCorrections(recordUserScope),
  ]);

  return (
    <>
      <PageHeader
        badge={isSuperAdmin ? "Super Admin Approval" : "Admin Approval"}
        title="Approval Correction"
        description={
          isSuperAdmin
            ? "Manage member attendance correction requests from all studios."
            : `Manage member attendance correction requests for studio ${currentUser.defaultStudio?.name ?? ""}.`
        }
      />
      <ToastNotificationListener successMessages={successMessages} errorMessages={errorMessages} />

      <CorrectionsApprovalClient
        currentUser={currentUser}
        pendingCorrections={corrections}
        historyCorrections={historyCorrections}
      />
    </>
  );
}
