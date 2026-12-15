"use client";

import { ArrowUpDown, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getMood } from "@/lib/signals/moods";
import {
  accountStatusColor,
  accountStatusLabel,
  getInternDaysRemaining,
  type UserWithRelations,
  workDayBalanceClass,
  workDayBalanceText,
} from "./roles-helpers";

type Props = {
  users: UserWithRelations[];
  totalFiltered: number;
  page: number;
  pageSize: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  sortField: string;
  onSort: (field: string) => void;
  canShowActions: boolean;
  isSuperAdmin: boolean;
  currentRole: string;
  onOpenView: (user: UserWithRelations) => void;
  onOpenEdit: (user: UserWithRelations) => void;
};

function InternCountdownBadge({ user }: { user: UserWithRelations }) {
  if (user.memberStatus !== "INTERN" || user.accountStatus !== "ACTIVE" || !user.internProfile) {
    return null;
  }
  const diff = getInternDaysRemaining(user.internProfile.endDate);
  if (diff < -3) {
    return (
      <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border-rose-300 dark:border-rose-700 animate-pulse">
        Overdue ({Math.abs(diff)}d past)
      </Badge>
    );
  }
  if (diff < 0) {
    return (
      <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse">
        Grace Period ({Math.min(3, Math.abs(diff))}/3)
      </Badge>
    );
  }
  if (diff === 0) {
    return (
      <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800">
        Ends Today
      </Badge>
    );
  }
  if (diff <= 7) {
    return (
      <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800">
        {diff}d left
      </Badge>
    );
  }
  return null;
}

const SORT_HEADERS = [
  { key: "name", label: "Name / Username" },
  { key: "memberStatus", label: "Member Type" },
  { key: "workDayBalance", label: "Workday Balance" },
  { key: "accountStatus", label: "Account Status" },
] as const;

export function RoleTable({
  users,
  totalFiltered,
  page,
  pageSize,
  totalPages,
  onPageChange,
  sortField,
  onSort,
  canShowActions,
  isSuperAdmin,
  currentRole,
  onOpenView,
  onOpenEdit,
}: Props) {
  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {SORT_HEADERS.map((col) => (
                <TableHead key={col.key} className="cursor-pointer select-none" onClick={() => onSort(col.key)}>
                  <div className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100">
                    {col.label}
                    <ArrowUpDown className={`size-3.5 ${sortField === col.key ? "text-blue-600 dark:text-blue-400" : "text-zinc-400"}`} />
                  </div>
                </TableHead>
              ))}
              {canShowActions && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {totalFiltered === 0 ? (
              <TableRow>
                <TableCell colSpan={canShowActions ? 5 : 4} className="p-0">
                  <EmptyState title="No members match this search or status." />
                </TableCell>
              </TableRow>
            ) : users.map((user) => {
              const mood = getMood(user.currentMood);
              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <div className={`size-8 rounded-full flex items-center justify-center text-lg shrink-0 border select-none ${mood.bgColor} ${mood.borderColor}`} title={mood.label}>
                        {mood.emoji}
                      </div>
                      <div>
                        <div onClick={() => onOpenView(user)} className="text-zinc-900 dark:text-zinc-100 hover:font-semibold transition-all cursor-pointer">
                          {user.name}
                        </div>
                        <div onClick={() => onOpenView(user)} className="text-xs text-zinc-500 dark:text-zinc-400 font-mono hover:font-semibold transition-all cursor-pointer">
                          @{user.username || "not_set"}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 items-start">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="secondary">{user.memberStatus}</Badge>
                        <InternCountdownBadge user={user} />
                      </div>
                      {user.memberStatus === "INTERN" && user.internProfile && (
                        <span className="text-[10px] text-zinc-500">
                          {user.internProfile.program} - {user.internProfile.institution}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={workDayBalanceClass(user.workDayBalance)}>
                      {workDayBalanceText(user.workDayBalance)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={accountStatusColor[user.accountStatus]}>
                      {accountStatusLabel[user.accountStatus]}
                    </Badge>
                  </TableCell>
                  {canShowActions && (
                    <TableCell className="text-right">
                      {(isSuperAdmin || (currentRole === "ADMIN" && user.role === "MEMBER")) && (
                        <Button variant="outline" size="sm" onClick={() => onOpenEdit(user)} className="h-8 px-2 text-xs">
                          <Edit className="size-3" aria-hidden="true" />
                          Edit
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {totalFiltered > pageSize && (
        <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, totalFiltered)} of {totalFiltered} users
          </span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(Math.max(1, page - 1))}>
              Previous
            </Button>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">Page {page} / {totalPages}</span>
            <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(Math.min(totalPages, page + 1))}>
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
