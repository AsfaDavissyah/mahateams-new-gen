"use client";

import { useMemo, useState, useTransition } from "react";
import { SearchInput } from "@/components/shared/filters/search-input";
import { restoreAccountAction } from "./actions";
import {
  ArchivedAccountsTableCard,
  type ArchivedUser,
} from "./_components/archived-accounts-table-card";
import { ReactivateInternDialog } from "./_components/reactivate-intern-dialog";

export type { ArchivedUser };

type Props = {
  initialUsers: ArchivedUser[];
};

export function ArchivedAccountsClient({ initialUsers }: Props) {
  const [users, setUsers] = useState<ArchivedUser[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "INACTIVE" | "ARCHIVED">("ALL");
  const [isPending, startTransition] = useTransition();
  const [internModalOpen, setInternModalOpen] = useState(false);
  const [selectedIntern, setSelectedIntern] = useState<ArchivedUser | null>(null);
  const [internModalRevision, setInternModalRevision] = useState(0);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const inactiveCount = useMemo(() => users.filter((u) => u.accountStatus === "INACTIVE").length, [users]);
  const archivedCount = useMemo(() => users.filter((u) => u.accountStatus === "ARCHIVED").length, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username && u.username.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "ALL" || u.accountStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchQuery, statusFilter, users]);

  const handleRestoreClick = (u: ArchivedUser) => {
    if (u.memberStatus === "INTERN" && u.internProfile) {
      setSelectedIntern(u);
      setInternModalRevision((r) => r + 1);
      setInternModalOpen(true);
      return;
    }

    if (!confirm(`Are you sure you want to restore account ${u.name} back to active status?`)) {
      return;
    }

    setRestoringId(u.id);
    startTransition(async () => {
      try {
        const res = await restoreAccountAction(u.id, { actionType: "DIRECT" });
        if (res.success) {
          setUsers((prev) => prev.filter((user) => user.id !== u.id));
        }
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to restore account.");
      } finally {
        setRestoringId(null);
      }
    });
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 self-start">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              statusFilter === "ALL"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            All ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("INACTIVE")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
              statusFilter === "INACTIVE"
                ? "bg-white dark:bg-zinc-800 text-amber-700 dark:text-amber-300 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            <span>Inactive</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
              {inactiveCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("ARCHIVED")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
              statusFilter === "ARCHIVED"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            <span>Archived</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold">
              {archivedCount}
            </span>
          </button>
        </div>

        <SearchInput
          className="w-full sm:max-w-sm"
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery("")}
          placeholder="Search name, email, or username..."
        />
      </div>

      <ArchivedAccountsTableCard
        users={filteredUsers}
        isPending={isPending}
        restoringId={restoringId}
        onRestore={handleRestoreClick}
      />

      <ReactivateInternDialog
        key={selectedIntern ? `${selectedIntern.id}-${internModalRevision}` : "empty-intern"}
        open={internModalOpen}
        onOpenChange={(v) => {
          setInternModalOpen(v);
          if (!v) setSelectedIntern(null);
        }}
        intern={selectedIntern}
        onRestored={(userId) => setUsers((prev) => prev.filter((u) => u.id !== userId))}
      />
    </div>
  );
}
