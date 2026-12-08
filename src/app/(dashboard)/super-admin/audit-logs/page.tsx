import { Suspense } from "react";
import { Clock } from "lucide-react";
import { InfoBanner } from "@/components/shared/card/info-banner";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { requireUser } from "@/lib/auth";
import { AuditLogsContent } from "./_components/audit-logs-content";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ actorId?: string; entity?: string; search?: string }>;
}) {
  const [, params] = await Promise.all([requireUser(), searchParams]);

  const filterActorId = params.actorId || "";
  const filterEntity = params.entity || "";
  const filterSearch = params.search || "";

  return (
    <>
      <PageHeader
        badge="Audit Trail"
        title="Administrator Audit Log"
        description="Monitor important action history performed by Admin and Super Admin."
      />
      <div className="space-y-6">
        <InfoBanner
          tone="info"
          icon={Clock}
          title="What is Audit Trail?"
          description="Audit Trail automatically records every crucial action performed by Owner/Super Admin and Admin (such as studio work schedule changes, leave/sick approvals, new account creations, or picket assignments). This system ensures full transparency, policy compliance, and security of Kolega attendance data."
        />

        <Suspense fallback={<PageSkeleton variant="table" rows={6} />}>
          <AuditLogsContent
            filterActorId={filterActorId}
            filterEntity={filterEntity}
            filterSearch={filterSearch}
          />
        </Suspense>
      </div>
    </>
  );
}
