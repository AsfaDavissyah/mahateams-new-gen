"use client";

import { useMemo, useState } from "react";
import {
  type HistoryFilterState,
  createInitialHistoryFilters,
} from "../_components/approval-history-toolbar";
import {
  type CurrentApprover,
  type RequestItem,
  filterAndSortRequests,
  useTableSort,
} from "../_components/approvals-helpers";
import { RequestsPendingTable } from "./_components/requests-pending-table";
import { RequestsHistoryTable } from "./_components/requests-history-table";

export function RequestsApprovalClient({
  currentUser,
  pendingRequests,
  historyRequests,
}: {
  currentUser: CurrentApprover;
  pendingRequests: RequestItem[];
  historyRequests: RequestItem[];
}) {
  const [historyFilters, setHistoryFilters] = useState<HistoryFilterState>(createInitialHistoryFilters);
  const [sortPending, onSortPending] = useTableSort("createdAt");
  const [sortHistory, onSortHistory] = useTableSort("updatedAt");

  const filteredPending = useMemo(
    () => filterAndSortRequests(pendingRequests, "", sortPending.field, sortPending.asc),
    [pendingRequests, sortPending],
  );
  const filteredHistory = useMemo(
    () =>
      filterAndSortRequests(
        historyRequests,
        historyFilters.query,
        sortHistory.field,
        sortHistory.asc,
        historyFilters,
      ),
    [historyRequests, historyFilters, sortHistory],
  );

  return (
    <div className="space-y-6 min-w-0 w-full max-w-full">
      <RequestsPendingTable items={filteredPending} currentUser={currentUser} onSort={onSortPending} />
      <RequestsHistoryTable
        items={filteredHistory}
        currentUser={currentUser}
        onSort={onSortHistory}
        filters={historyFilters}
        onFiltersChange={setHistoryFilters}
      />
    </div>
  );
}
