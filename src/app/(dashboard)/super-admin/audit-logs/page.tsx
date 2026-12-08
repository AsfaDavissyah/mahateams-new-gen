import { Clock } from "lucide-react";
import { SectionCard } from "@/components/shared/card/section-card";
import { requireUser } from "@/lib/auth";
import { getAuditLogsData } from "@/data/audit-logs";
import { AuditLogsTableClient } from "./audit-logs-table-client";
import { AuditLogsFilterClient } from "./audit-logs-filter-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ actorId?: string; entity?: string; search?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const filterActorId = params.actorId || "";
  const filterEntity = params.entity || "";
  const filterSearch = params.search || "";

  // Query logs + entities + actors
  const { logs, entities, actors } = await getAuditLogsData({
    actorId: filterActorId,
    entity: filterEntity,
    search: filterSearch,
  });

  return (
    <>
      <PageHeader badge="Audit Trail" title="Administrator Audit Log" description="Monitor important action history performed by Admin and Super Admin." />
      <div className="space-y-6">
        {/* Info Banner */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 dark:bg-primary/10 p-4 text-sm text-zinc-900 dark:text-zinc-100 flex items-start gap-3">
          <Clock className="size-5 text-primary mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-50 mb-1">
              What is Audit Trail?
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Audit Trail automatically records every crucial action performed by Owner/Super Admin and Admin (such as studio work schedule changes, leave/sick approvals, new account creations, or picket assignments). This system ensures full transparency, policy compliance, and security of Kolega attendance data.
            </p>
          </div>
        </div>

        {/* Filters */}
        <AuditLogsFilterClient
          actors={actors}
          entities={entities}
          initialActorId={filterActorId}
          initialEntity={filterEntity}
          initialSearch={filterSearch}
        />

        {/* Logs Table */}
        <SectionCard
          title={`Action History (${logs.length} logs)`}
          description="Displaying up to 200 latest action logs."
          icon={Clock}
        >
          <AuditLogsTableClient logs={logs} />
        </SectionCard>
      </div>
    </>
  );
}
