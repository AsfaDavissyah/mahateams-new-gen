"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/form/submit-button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { formatInputDate, type UserWithRelations } from "./roles-helpers";
import { UserInternFields } from "./user-intern-fields";
import { UserPinResetBox } from "./user-pin-reset-box";

const PICKET_DAYS = [
  ["SENIN", "Monday"], ["SELASA", "Tuesday"], ["RABU", "Wednesday"],
  ["KAMIS", "Thursday"], ["JUMAT", "Friday"], ["SABTU", "Saturday"], ["MINGGU", "Sunday"],
] as const;

const selectCls =
  "h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedUser: UserWithRelations | null;
  isSuperAdmin: boolean;
  studios: Array<{ id: string; name: string }>;
  mentors: Array<{ id: string; name: string }>;
  editMemberStatus: string;
  onMemberStatusChange: (status: string) => void;
  editAccountStatus: string;
  onAccountStatusChange: (status: string) => void;
  editAnnualLeave: number;
  onAnnualLeaveChange: (days: number) => void;
  editMentorId: string;
  onMentorChange: (id: string) => void;
  resetPinLoading: boolean;
  onResetPin: () => void;
  errorMsg: string;
  isPending: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
};

export function UserEditDialog(props: Props) {
  const {
    open, onOpenChange, selectedUser, isSuperAdmin, studios, mentors,
    editMemberStatus, onMemberStatusChange, editAccountStatus, onAccountStatusChange,
    editAnnualLeave, onAnnualLeaveChange, editMentorId, onMentorChange,
    resetPinLoading, onResetPin, errorMsg, isPending, onSubmit,
  } = props;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Member Information</DialogTitle>
          <DialogDescription>
            Update profile details, studio assignment, or account status.
          </DialogDescription>
        </DialogHeader>
        {selectedUser && (
          <form onSubmit={onSubmit} className="grid gap-3 py-2">
            <input type="hidden" name="userId" value={selectedUser.id} />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Full Name *</label>
                <Input name="name" defaultValue={selectedUser.name} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Username</label>
                <Input name="username" defaultValue={selectedUser.username || ""} placeholder="username" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Email *</label>
                <Input name="email" type="email" defaultValue={selectedUser.email} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Birth Date</label>
                <Input name="birthDate" type="date" defaultValue={formatInputDate(selectedUser.birthDate)} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Role *</label>
                <select name="role" className={`${selectCls} disabled:opacity-80`} defaultValue={selectedUser.role} disabled={!isSuperAdmin}>
                  <option value="MEMBER">Member</option>
                  {isSuperAdmin && <option value="ADMIN">Admin</option>}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Account Status Approval *</label>
                <select name="accountStatus" className={selectCls} value={editAccountStatus} onChange={(e) => onAccountStatusChange(e.target.value)}>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>

            {editAccountStatus !== selectedUser.accountStatus && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Perubahan status ini akan dicatat sebagai persetujuan Super Admin di audit log.
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Member Type *</label>
                <select name="memberStatus" className={selectCls} value={editMemberStatus} onChange={(e) => onMemberStatusChange(e.target.value)}>
                  <option value="TEAM">Team</option>
                  <option value="INTERN">Intern</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Default Studio</label>
                <select name="defaultStudioId" required className={selectCls} defaultValue={selectedUser.defaultStudioId ?? ""}>
                  <option value="">Select studio</option>
                  {studios.map((st) => (<option key={st.id} value={st.id}>{st.name}</option>))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Default Picket Day</label>
                <select name="picketDay" className={selectCls} defaultValue={selectedUser.picketDay ?? ""}>
                  <option value="">No picket</option>
                  {PICKET_DAYS.map(([val, lbl]) => (<option key={val} value={val}>{lbl}</option>))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Workday Balance</label>
                <Input name="workDayBalance" type="number" defaultValue={selectedUser.workDayBalance} disabled={!isSuperAdmin} />
                <p className="text-[10px] text-zinc-500">Negative means replacement-day debt, positive means surplus.</p>
              </div>
            </div>

            {editMemberStatus === "TEAM" && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold">Annual Leave Balance</label>
                <div className="flex gap-2">
                  <Input name="annualLeaveBalance" type="number" value={editAnnualLeave} onChange={(e) => onAnnualLeaveChange(Number(e.target.value))} disabled={!isSuperAdmin} />
                  <Button type="button" variant="outline" onClick={() => onAnnualLeaveChange(12)} disabled={!isSuperAdmin} className="h-9 px-3 shrink-0">Reset</Button>
                </div>
                <p className="text-[10px] text-zinc-500">Current annual leave balance. Default is 12 days.</p>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">Admin Notes</label>
              <Textarea name="notes" defaultValue={selectedUser.notes || ""} placeholder="Add special notes for this member (e.g. sick mid-work, compensation time dispensations, etc.)" className="min-h-[80px]" />
            </div>

            {editMemberStatus === "INTERN" && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Active Placement Studio</label>
                  <select name="placementStudioId" className={selectCls} defaultValue={selectedUser.placements[0]?.studioId ?? ""}>
                    <option value="">No active placement</option>
                    {studios.map((st) => (<option key={st.id} value={st.id}>{st.name}</option>))}
                  </select>
                </div>
                <UserInternFields mentors={mentors} mentorId={editMentorId} onMentorChange={onMentorChange} selectedUser={selectedUser} />
              </>
            )}

            <UserPinResetBox
              disabled={resetPinLoading || isPending || selectedUser.role === "SUPER_ADMIN"}
              loading={resetPinLoading}
              onResetPin={onResetPin}
            />

            {errorMsg && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-2 mt-1">{errorMsg}</p>
            )}

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
              <SubmitButton pending={isPending} loadingText="Saving...">
                {editAccountStatus !== selectedUser.accountStatus ? "Approve & Save" : "Save Changes"}
              </SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
