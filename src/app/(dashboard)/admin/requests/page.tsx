import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/auth";
import {
  getPendingRequests,
  getHistoryRequests,
  getDualStudioFilter,
} from "@/data/corrections";
import { RequestsApprovalClient } from "./requests-approval-client";
import { ToastNotificationListener } from "@/components/providers/toast-notification-listener";
import { PageHeader } from "@/components/shared/page-header";

const successMessages: Record<string, string> = {
  approve: "Permission request approved successfully.",
  reject: "Permission request rejected successfully.",
  deleted: "Permission request deleted successfully and attendance effects restored.",
};

const errorMessages: Record<string, string> = {
  "invalid-action": "Invalid approval action.",
  "review-failed": "Failed to process permission request review.",
  "not-found": "Permission request not found.",
};

export default async function AdminRequestsApprovalPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string; tab?: string }>;
}) {
  const params = await searchParams;
  if (params.tab === "corrections") {
    redirect("/admin/corrections");
  }

  const currentUser = await requireUser();
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const userScope = isSuperAdmin
    ? {}
    : { user: getDualStudioFilter(currentUser.defaultStudioId) };

  const [requests, historyRequests] = await Promise.all([
    getPendingRequests(userScope),
    getHistoryRequests(userScope),
  ]);

  return (
    <>
      <PageHeader
        badge={isSuperAdmin ? "Super Admin Approval" : "Admin Approval"}
        title="Approval Permission"
        description={
          isSuperAdmin
            ? "Manage member leave, sick, dispensation, and WFH requests from all studios."
            : `Manage member leave, sick, dispensation, and WFH requests for studio ${currentUser.defaultStudio?.name ?? ""}.`
        }
      />
      <ToastNotificationListener successMessages={successMessages} errorMessages={errorMessages} />

      <RequestsApprovalClient
        currentUser={currentUser}
        pendingRequests={requests}
        historyRequests={historyRequests}
      />
    </>
  );
}
