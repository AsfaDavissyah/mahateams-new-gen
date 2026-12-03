import { requireUser } from "@/lib/auth";
import {
  getPendingRequests,
  getHistoryRequests,
  getPendingCorrections,
  getHistoryCorrections,
  getDualStudioFilter,
} from "@/data/corrections";
import { ApprovalsTabsClient } from "./approvals-tabs-client";
import { ToastNotificationListener } from "@/components/toast-notification-listener";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

const successMessages: Record<string, string> = {
  approve: "Approval action processed successfully.",
  reject: "Rejection action processed successfully.",
  deleted: "Request or correction record deleted successfully and attendance effects restored.",
};

export default async function AdminApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string; tab?: string }>;
}) {
  const currentUser = await requireUser();
  const params = await searchParams;

  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const userScope = isSuperAdmin
    ? {}
    : { user: getDualStudioFilter(currentUser.defaultStudioId) };
  const recordUserScope = isSuperAdmin
    ? {}
    : { attendanceRecord: { user: getDualStudioFilter(currentUser.defaultStudioId) } };

  const [requests, corrections, historyRequests, historyCorrections] = await Promise.all([
    getPendingRequests(userScope),
    getPendingCorrections(recordUserScope),
    getHistoryRequests(userScope),
    getHistoryCorrections(recordUserScope),
  ]);

  const defaultTab = params.tab || "requests";

  return (
    <>
      <PageHeader
        badge={currentUser.role === "SUPER_ADMIN" ? "Super Admin Approval" : "Admin Approval"}
        title="Approvals & Requests"
        description={
          currentUser.role === "SUPER_ADMIN"
            ? "Manage member leave requests and attendance correction requests from all studios."
            : `Manage member leave requests and attendance correction requests for studio ${currentUser.defaultStudio?.name ?? ""}.`
        }
      />
      <ToastNotificationListener successMessages={successMessages} />

      <ApprovalsTabsClient
        currentUser={currentUser}
        pendingRequests={requests}
        pendingCorrections={corrections}
        historyRequests={historyRequests}
        historyCorrections={historyCorrections}
        defaultTab={defaultTab}
      />
    </>
  );
}
