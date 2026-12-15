"use client";

import { useMemo, useState } from "react";
import { SearchInput } from "@/components/shared/filters/search-input";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [sortPending, onSortPending] = useTableSort("createdAt");
  const [sortHistory, onSortHistory] = useTableSort("updatedAt");

  const filteredPending = useMemo(
    () => filterAndSortCorrections(pendingCorrections, searchQuery, sortPending.field, sortPending.asc),
    [pendingCorrections, searchQuery, sortPending],
  );
  const filteredHistory = useMemo(
    () => filterAndSortCorrections(historyCorrections, searchQuery, sortHistory.field, sortHistory.asc),
    [historyCorrections, searchQuery, sortHistory],
  );

  return (
    <div className="space-y-6 min-w-0 w-full max-w-full">
      <SearchInput
        className="max-w-sm"
        value={searchQuery}
        onChange={setSearchQuery}
        onClear={() => setSearchQuery("")}
        placeholder="Search full name..."
      />
      <CorrectionsPendingTable items={filteredPending} currentUser={currentUser} onSort={onSortPending} />
      <CorrectionsHistoryTable items={filteredHistory} currentUser={currentUser} onSort={onSortHistory} />
    </div>
  );
}
