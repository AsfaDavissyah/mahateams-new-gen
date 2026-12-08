"use client";

import { useMemo, useState, useTransition } from "react";
import { UserCog } from "lucide-react";
import { toast } from "sonner";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionCard } from "@/components/shared/card/section-card";
import { AttendanceDetailDialog, type DetailRecord } from "@/app/(dashboard)/laporan-presensi/attendance-detail-dialog";
import { createUserAction, updateUserAction, resetUserPinAction } from "./actions";
import {
  buildDetailRecordForDialog,
  filterAndSortUsers,
  getInternDaysRemaining,
  type UserWithRelations,
} from "./_components/roles-helpers";
import { RoleFilters } from "./_components/role-filters";
import { RoleTable } from "./_components/role-table";
import { UserAddDialog } from "./_components/user-add-dialog";
import { UserEditDialog } from "./_components/user-edit-dialog";

export function RolesClient({
  currentUser,
  users,
  studios,
  mentors,
  initialSearch = "",
}: {
  currentUser: { id: string; role: string; defaultStudioId: string | null };
  users: UserWithRelations[];
  studios: Array<{ id: string; name: string }>;
  mentors: Array<{ id: string; name: string }>;
  initialSearch?: string;
}) {
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const canShowActions = isSuperAdmin || currentUser.role === "ADMIN";

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithRelations | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewUser, setViewUser] = useState<UserWithRelations | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [addMemberStatus, setAddMemberStatus] = useState("TEAM");
  const [editMemberStatus, setEditMemberStatus] = useState("TEAM");
  const [editAccountStatus, setEditAccountStatus] = useState("ACTIVE");
  const [editAnnualLeave, setEditAnnualLeave] = useState(12);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [resetPinLoading, setResetPinLoading] = useState(false);
  const [studioFilter, setStudioFilter] = useState("ALL");
  const [memberTypeFilter, setMemberTypeFilter] = useState<"ALL" | "TEAM" | "INTERN">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "INACTIVE" | "ARCHIVED" | "ENDING_SOON">("ACTIVE");
  const [addMentorId, setAddMentorId] = useState("");
  const [editMentorId, setEditMentorId] = useState("");
  const [sortField, setSortField] = useState<string>("name");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState("");

  async function handleResetPin() {
    if (!selectedUser) return;
    if (!confirm(`Reset PIN Keamanan ${selectedUser.name} ke default (000000)?`)) return;

    setResetPinLoading(true);
    try {
      const res = await resetUserPinAction(selectedUser.id);
      if (res.success) toast.success(`PIN Keamanan ${selectedUser.name} berhasil di-reset ke 000000.`);
      else toast.error(res.error || "Gagal mereset PIN.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mereset PIN.");
    } finally {
      setResetPinLoading(false);
    }
  }

  const endingSoonCount = useMemo(
    () => users.filter((u) => u.memberStatus === "INTERN" && Boolean(u.internProfile) && u.accountStatus === "ACTIVE" && getInternDaysRemaining(u.internProfile!.endDate) <= 7).length,
    [users]
  );

  const handleSort = (field: string) => {
    setSortAsc((prev) => (sortField === field ? !prev : true));
    setSortField(field);
  };

  const handleOpenEdit = (user: UserWithRelations) => {
    setSelectedUser(user);
    setEditMemberStatus(user.memberStatus);
    setEditAccountStatus(user.accountStatus);
    setEditMentorId(user.internProfile?.mentorId ?? "");
    setEditAnnualLeave(user.annualLeaveBalance);
    setErrorMsg("");
    setEditOpen(true);
  };

  const filteredUsers = useMemo(
    () =>
      filterAndSortUsers(users, {
        isSuperAdmin,
        defaultStudioId: currentUser.defaultStudioId,
        studioFilter,
        memberTypeFilter,
        statusFilter,
        searchQuery,
        sortField,
        sortAsc,
      }),
    [isSuperAdmin, currentUser.defaultStudioId, studioFilter, memberTypeFilter, statusFilter, searchQuery, sortField, sortAsc, users]
  );

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    return filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize);
  }, [filteredUsers, page, totalPages]);
  const totalTeam = useMemo(() => filteredUsers.filter((u) => u.memberStatus === "TEAM").length, [filteredUsers]);
  const totalIntern = useMemo(() => filteredUsers.filter((u) => u.memberStatus === "INTERN").length, [filteredUsers]);

  const handleAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const form = e.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const res = await createUserAction(formData);
      if (!res.success) setErrorMsg(res.error || "Failed to create user.");
      else {
        setAddOpen(false);
        form.reset();
        setAddMemberStatus("TEAM");
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateUserAction(formData);
      if (!res.success) setErrorMsg(res.error || "Failed to update user.");
      else setEditOpen(false);
    });
  };

  const detailRecordForDialog = useMemo<DetailRecord | null>(
    () => buildDetailRecordForDialog(viewUser, mentors),
    [viewUser, mentors]
  );

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800">
          <CardHeader className="p-4 text-center">
            <CardDescription className="font-medium text-zinc-500 dark:text-zinc-400">Total Team</CardDescription>
            <CardTitle className="mt-1 text-4xl font-bold text-blue-700 dark:text-blue-400">{totalTeam}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800">
          <CardHeader className="p-4 text-center">
            <CardDescription className="font-medium text-zinc-500 dark:text-zinc-400">Total Intern</CardDescription>
            <CardTitle className="mt-1 text-4xl font-bold text-amber-600 dark:text-amber-400">{totalIntern}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <SectionCard
        title="Studio Users"
        description={
          isSuperAdmin
            ? "Super Admin has full access to create, edit, and manage member accounts."
            : "Admin can only view members in their assigned studio."
        }
        icon={UserCog}
      >
        <div className="grid gap-4">
          <RoleFilters
            isSuperAdmin={isSuperAdmin}
            canShowAdd={canShowActions}
            defaultStudioId={currentUser.defaultStudioId}
            studios={studios}
            studioFilter={studioFilter}
            onStudioChange={(v) => { setStudioFilter(v); setPage(1); }}
            memberTypeFilter={memberTypeFilter}
            onMemberTypeChange={(v) => { setMemberTypeFilter(v); setPage(1); }}
            searchQuery={searchQuery}
            onSearchChange={(v) => { setSearchQuery(v); setPage(1); }}
            statusFilter={statusFilter}
            onStatusChange={(v) => { setStatusFilter(v); setPage(1); }}
            endingSoonCount={endingSoonCount}
            onAddClick={() => { setErrorMsg(""); setAddOpen(true); }}
          />
          <RoleTable
            users={paginatedUsers}
            totalFiltered={filteredUsers.length}
            page={page}
            pageSize={pageSize}
            totalPages={totalPages}
            onPageChange={setPage}
            sortField={sortField}
            onSort={handleSort}
            canShowActions={canShowActions}
            isSuperAdmin={isSuperAdmin}
            currentRole={currentUser.role}
            onOpenView={(u) => { setViewUser(u); setViewOpen(true); }}
            onOpenEdit={handleOpenEdit}
          />
        </div>
      </SectionCard>

      <UserAddDialog
        open={addOpen} onOpenChange={setAddOpen} isSuperAdmin={isSuperAdmin}
        studios={studios} mentors={mentors} memberStatus={addMemberStatus}
        onMemberStatusChange={setAddMemberStatus} mentorId={addMentorId}
        onMentorChange={setAddMentorId} errorMsg={errorMsg} isPending={isPending} onSubmit={handleAddSubmit}
      />

      <UserEditDialog
        open={editOpen} onOpenChange={setEditOpen} selectedUser={selectedUser}
        isSuperAdmin={isSuperAdmin} studios={studios} mentors={mentors}
        editMemberStatus={editMemberStatus} onMemberStatusChange={setEditMemberStatus}
        editAccountStatus={editAccountStatus} onAccountStatusChange={setEditAccountStatus}
        editAnnualLeave={editAnnualLeave} onAnnualLeaveChange={setEditAnnualLeave}
        editMentorId={editMentorId} onMentorChange={setEditMentorId}
        resetPinLoading={resetPinLoading} onResetPin={handleResetPin}
        errorMsg={errorMsg} isPending={isPending} onSubmit={handleEditSubmit}
      />

      <AttendanceDetailDialog record={detailRecordForDialog} open={viewOpen} onOpenChange={setViewOpen} />
    </div>
  );
}
