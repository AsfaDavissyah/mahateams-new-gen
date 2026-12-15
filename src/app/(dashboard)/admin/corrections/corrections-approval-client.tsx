"use client";

import { useMemo, useState } from "react";
import {
  type HistoryFilterState,
  createInitialHistoryFilters,
} from "../_components/approval-history-toolbar";
import {
  type CorrectionItem,
  type CurrentApprover,
  filterAndSortCorrections,
  useTableSort,
} from "../_components/approvals-helpers";
import { CorrectionsPendingTable } from "./_components/corrections-pending-table";
import { CorrectionsHistoryTable } from "./_components/corrections-history-table";

export function CorrectionsApprovalClient({
  currentUser,
  pendingCorrections,
  historyCorrections,
}: {
  currentUser: CurrentApprover;
  pendingCorrections: CorrectionItem[];
  historyCorrections: CorrectionItem[];
}) {
  const [historyFilters, setHistoryFilters] = useState<HistoryFilterState>(createInitialHistoryFilters);
  const [sortPending, onSortPending] = useTableSort("createdAt");
  const [sortHistory, onSortHistory] = useTableSort("updatedAt");

  const filteredPending = useMemo(
    () => filterAndSortCorrections(pendingCorrections, "", sortPending.field, sortPending.asc),
    [pendingCorrections, sortPending],
  );
  const filteredHistory = useMemo(
    () =>
      filterAndSortCorrections(
        historyCorrections,
        historyFilters.query,
        sortHistory.field,
        sortHistory.asc,
        historyFilters,
      ),
    [historyCorrections, historyFilters, sortHistory],
  );

  return (
    <div className="space-y-6 min-w-0 w-full max-w-full">
      <CorrectionsPendingTable items={filteredPending} currentUser={currentUser} onSort={onSortPending} />
      <CorrectionsHistoryTable
        items={filteredHistory}
        currentUser={currentUser}
        onSort={onSortHistory}
        filters={historyFilters}
        onFiltersChange={setHistoryFilters}
      />
    </div>
  );
}
