"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/form/submit-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UserInternFields } from "./user-intern-fields";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSuperAdmin: boolean;
  studios: Array<{ id: string; name: string }>;
  mentors: Array<{ id: string; name: string }>;
  memberStatus: string;
  onMemberStatusChange: (status: string) => void;
  mentorId: string;
  onMentorChange: (id: string) => void;
  errorMsg: string;
  isPending: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
};

export function UserAddDialog({
  open,
  onOpenChange,
  isSuperAdmin,
  studios,
  mentors,
  memberStatus,
  onMemberStatusChange,
  mentorId,
  onMentorChange,
  errorMsg,
  isPending,
  onSubmit,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Member Baru</DialogTitle>
          <DialogDescription>
            Buat akun baru untuk karyawan atau mahasiswa magang (Intern).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-3 py-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Full Name *</label>
              <Input name="name" placeholder="Full name" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Username</label>
              <Input name="username" placeholder="username" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Email *</label>
              <Input name="email" type="email" placeholder="email@domain.com" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Password *</label>
              <Input name="password" type="password" placeholder="Min. 6 karakter" required minLength={6} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Birth Date</label>
              <Input name="birthDate" type="date" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Role *</label>
              <select
                name="role"
                className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none disabled:opacity-80"
                defaultValue="MEMBER"
                disabled={!isSuperAdmin}
              >
                <option value="MEMBER">Member</option>
                {isSuperAdmin && <option value="ADMIN">Admin</option>}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Member Type *</label>
              <select
                name="memberStatus"
                className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                value={memberStatus}
                onChange={(e) => onMemberStatusChange(e.target.value)}
              >
                <option value="TEAM">Team</option>
                <option value="INTERN">Intern</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Default Studio</label>
              <select
                name="defaultStudioId"
                required
                className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                defaultValue=""
              >
                <option value="">Select studio</option>
                {studios.map((st) => (
                  <option key={st.id} value={st.id}>{st.name}</option>
                ))}
              </select>
            </div>
          </div>

          {memberStatus === "TEAM" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Annual Leave Balance</label>
              <Input name="annualLeaveBalance" type="number" defaultValue={12} min={0} placeholder="Default 12 days" />
              <p className="text-[10px] text-zinc-500">Default annual leave quota for team member.</p>
            </div>
          )}

          {memberStatus === "INTERN" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Placement Studio Awal</label>
              <select
                name="placementStudioId"
                className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none"
                defaultValue=""
              >
                <option value="">No placement</option>
                {studios.map((st) => (
                  <option key={st.id} value={st.id}>{st.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold">Admin Notes</label>
            <Textarea
              name="notes"
              placeholder="Add special notes for this member (e.g. sick mid-work, compensation time dispensations, etc.)"
              className="min-h-[80px]"
            />
          </div>

          {memberStatus === "INTERN" && (
            <UserInternFields mentors={mentors} mentorId={mentorId} onMentorChange={onMentorChange} />
          )}

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2 mt-1">{errorMsg}</p>
          )}

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <SubmitButton pending={isPending} loadingText="Saving...">
              Save Member
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
