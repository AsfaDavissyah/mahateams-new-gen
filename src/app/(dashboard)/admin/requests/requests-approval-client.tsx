"use client";

import { useMemo, useState } from "react";
import { SearchInput } from "@/components/shared/filters/search-input";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [sortPending, onSortPending] = useTableSort("createdAt");
  const [sortHistory, onSortHistory] = useTableSort("updatedAt");

  const filteredPending = useMemo(
    () => filterAndSortRequests(pendingRequests, searchQuery, sortPending.field, sortPending.asc),
    [pendingRequests, searchQuery, sortPending],
  );
  const filteredHistory = useMemo(
    () => filterAndSortRequests(historyRequests, searchQuery, sortHistory.field, sortHistory.asc),
    [historyRequests, searchQuery, sortHistory],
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
      <RequestsPendingTable items={filteredPending} currentUser={currentUser} onSort={onSortPending} />
      <RequestsHistoryTable items={filteredHistory} currentUser={currentUser} onSort={onSortHistory} />
    </div>
  );
}
