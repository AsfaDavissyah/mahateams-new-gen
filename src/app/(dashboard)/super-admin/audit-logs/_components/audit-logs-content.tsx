import { Clock } from "lucide-react";
import { SectionCard } from "@/components/shared/card/section-card";
import { getAuditLogsData } from "@/data/audit-logs";
import { AuditLogsFilterClient } from "../audit-logs-filter-client";
import { AuditLogsTableClient } from "../audit-logs-table-client";

type Props = {
  filterActorId: string;
  filterEntity: string;
  filterSearch: string;
};

/** Async Audit Logs filter and table block streamed inside Suspense. */
export async function AuditLogsContent({ filterActorId, filterEntity, filterSearch }: Props) {
  const { logs, entities, actors } = await getAuditLogsData({
    actorId: filterActorId,
    entity: filterEntity,
    search: filterSearch,
  });

  return (
    <>
      <AuditLogsFilterClient
        actors={actors}
        entities={entities}
        initialActorId={filterActorId}
        initialEntity={filterEntity}
        initialSearch={filterSearch}
      />

      <SectionCard
        title={`Action History (${logs.length} logs)`}
        description="Displaying up to 200 latest action logs."
        icon={Clock}
      >
        <AuditLogsTableClient logs={logs} />
      </SectionCard>
    </>
  );
}
