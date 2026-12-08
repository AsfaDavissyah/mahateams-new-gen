"use client";

import { useMemo, useState } from "react";
import { SearchInput } from "@/components/shared/filters/search-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type CorrectionItem,
  type CurrentApprover,
  type RequestItem,
  filterAndSortCorrections,
  filterAndSortRequests,
} from "./_components/approvals-helpers";
import { RequestsPendingTable } from "./_components/requests-pending-table";
import { RequestsHistoryTable } from "./_components/requests-history-table";
import { CorrectionsPendingTable } from "./_components/corrections-pending-table";
import { CorrectionsHistoryTable } from "./_components/corrections-history-table";

type Props = {
  currentUser: CurrentApprover;
  pendingRequests: RequestItem[];
  pendingCorrections: CorrectionItem[];
  historyRequests: RequestItem[];
  historyCorrections: CorrectionItem[];
  defaultTab: string;
};

function useTableSort(initialField: string, initialAsc = false) {
  const [sort, setSort] = useState({ field: initialField, asc: initialAsc });
  const toggle = (field: string) =>
    setSort((prev) => ({ field, asc: prev.field === field ? !prev.asc : true }));
  return [sort, toggle] as const;
}

export function ApprovalsTabsClient({
  currentUser,
  pendingRequests,
  pendingCorrections,
  historyRequests,
  historyCorrections,
  defaultTab,
}: Props) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [searchReq, setSearchReq] = useState("");
  const [searchCorr, setSearchCorr] = useState("");

  const [sortPendingReq, onSortPendingReq] = useTableSort("createdAt");
  const [sortPendingCorr, onSortPendingCorr] = useTableSort("createdAt");
  const [sortHistoryReq, onSortHistoryReq] = useTableSort("updatedAt");
  const [sortHistoryCorr, onSortHistoryCorr] = useTableSort("updatedAt");

  const filteredPendingReq = useMemo(
    () => filterAndSortRequests(pendingRequests, searchReq, sortPendingReq.field, sortPendingReq.asc),
    [pendingRequests, searchReq, sortPendingReq]
  );
  const filteredHistoryReq = useMemo(
    () => filterAndSortRequests(historyRequests, searchReq, sortHistoryReq.field, sortHistoryReq.asc),
    [historyRequests, searchReq, sortHistoryReq]
  );
  const filteredPendingCorr = useMemo(
    () => filterAndSortCorrections(pendingCorrections, searchCorr, sortPendingCorr.field, sortPendingCorr.asc),
    [pendingCorrections, searchCorr, sortPendingCorr]
  );
  const filteredHistoryCorr = useMemo(
    () => filterAndSortCorrections(historyCorrections, searchCorr, sortHistoryCorr.field, sortHistoryCorr.asc),
    [historyCorrections, searchCorr, sortHistoryCorr]
  );

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full min-w-0 max-w-full">
      <TabsList className="mb-4">
        <TabsTrigger value="requests">Leave & WFH Requests</TabsTrigger>
        <TabsTrigger value="corrections">Attendance Corrections</TabsTrigger>
      </TabsList>

      <TabsContent value="requests" className="space-y-6 min-w-0 w-full max-w-full">
        <SearchInput
          className="max-w-sm mb-4"
          value={searchReq}
          onChange={setSearchReq}
          onClear={() => setSearchReq("")}
          placeholder="Search full name..."
        />
        <RequestsPendingTable items={filteredPendingReq} currentUser={currentUser} onSort={onSortPendingReq} />
        <RequestsHistoryTable items={filteredHistoryReq} currentUser={currentUser} onSort={onSortHistoryReq} />
      </TabsContent>

      <TabsContent value="corrections" className="space-y-6 min-w-0 w-full max-w-full">
        <SearchInput
          className="max-w-sm mb-4"
          value={searchCorr}
          onChange={setSearchCorr}
          onClear={() => setSearchCorr("")}
          placeholder="Search full name..."
        />
        <CorrectionsPendingTable items={filteredPendingCorr} currentUser={currentUser} onSort={onSortPendingCorr} />
        <CorrectionsHistoryTable items={filteredHistoryCorr} currentUser={currentUser} onSort={onSortHistoryCorr} />
      </TabsContent>
    </Tabs>
  );
}
