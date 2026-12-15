"use client";

import { RotateCcw, UserMinus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCard } from "@/components/shared/card/table-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { formatDateTimeJakarta as formatDate } from "@/lib/calendar/dates";
import { ROLE_LABEL } from "@/lib/auth/roles";
import type { AccountStatus, MemberStatus, UserRole } from "@/generated/prisma/client";

export type ArchivedUser = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: UserRole;
  memberStatus: MemberStatus;
  accountStatus: AccountStatus;
  defaultStudio: { name: string } | null;
  internProfile?: {
    program: string;
    institution: string;
    endDate: Date;
  } | null;
  updatedAt: Date;
};

const memberStatusLabel: Record<string, string> = {
  TEAM: "Staff / Team",
  INTERN: "Intern",
};

type Props = {
  users: ArchivedUser[];
  isPending: boolean;
  restoringId: string | null;
  onRestore: (user: ArchivedUser) => void;
};

/** Table card displaying filtered inactive and archived user accounts. */
export function ArchivedAccountsTableCard({ users, isPending, restoringId, onRestore }: Props) {
  return (
    <TableCard
      title="Inactive & Archived Accounts List"
      description="Displaying all deactivated, completed intern, and archived accounts. These accounts cannot log in unless restored."
      icon={UserMinus}
    >
      <div className="overflow-x-auto">
        <DataTable<ArchivedUser>
          data={users}
          rowKey={(u) => u.id}
          emptyTitle="No matching inactive or archived accounts found."
          columns={[
            {
              header: "Member Name",
              cell: (u) => (
                <div className="flex flex-col">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{u.name}</span>
                  <span className="text-[10px] text-zinc-500">{u.email}</span>
                </div>
              ),
            },
            {
              header: "Username",
              className: "font-mono text-xs",
              cell: (u) => u.username || "-",
            },
            {
              header: "Account Status",
              cell: (u) =>
                u.accountStatus === "INACTIVE" ? (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                  >
                    Inactive
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-2 py-0.5 bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700"
                  >
                    Archived
                  </Badge>
                ),
            },
            {
              header: "Role",
              cell: (u) => (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium">
                  {ROLE_LABEL[u.role as keyof typeof ROLE_LABEL] || u.role}
                </Badge>
              ),
            },
            {
              header: "Member Status",
              cell: (u) => (
                <div className="flex flex-col">
                  <span className="text-xs font-medium">{memberStatusLabel[u.memberStatus] || u.memberStatus}</span>
                  {u.memberStatus === "INTERN" && u.internProfile && (
                    <span className="text-[10px] text-zinc-500">
                      {u.internProfile.program} - {u.internProfile.institution}
                    </span>
                  )}
                </div>
              ),
            },
            {
              header: "Home Studio",
              className: "text-xs text-zinc-700 dark:text-zinc-300",
              cell: (u) => u.defaultStudio?.name || "-",
            },
            {
              header: "Last Updated",
              className: "text-xs font-mono text-zinc-500",
              cell: (u) => formatDate(u.updatedAt),
            },
            {
              header: "Action",
              className: "text-right",
              cell: (u) => (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => onRestore(u)}
                  className="text-[10px] h-7 px-2 border-zinc-200 dark:border-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 hover:text-emerald-600 shadow-none"
                >
                  {restoringId === u.id && isPending ? (
                    <LoadingSpinner size={12} className="mr-1" />
                  ) : (
                    <RotateCcw className="size-3 mr-1" />
                  )}
                  Restore Account
                </Button>
              ),
            },
          ] satisfies DataTableColumn<ArchivedUser>[]}
        />
      </div>
    </TableCard>
  );
}
