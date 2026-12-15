"use client";

import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/infra/utils";
import { formatInputDate, getInternDaysRemaining, type UserWithRelations } from "./roles-helpers";

type Props = {
  mentors: Array<{ id: string; name: string }>;
  mentorId: string;
  onMentorChange: (id: string) => void;
  selectedUser?: UserWithRelations;
};

function InternStatusPill({ user }: { user: UserWithRelations }) {
  if (!user.internProfile) return null;
  if (user.accountStatus !== "ACTIVE") {
    return (
      <div className="px-2 py-0.5 rounded text-[10px] font-semibold border bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700">
        Inactive Account ({user.accountStatus === "ARCHIVED" ? "Archived" : "Deactivated"})
      </div>
    );
  }
  const diff = getInternDaysRemaining(user.internProfile.endDate);
  const pillClass =
    diff < -3
      ? "bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-700 animate-pulse"
      : diff < 0
      ? "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse"
      : diff === 0
      ? "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      : diff <= 7
      ? "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700";

  const text =
    diff < -3
      ? `Overdue (${Math.abs(diff)} Days Past)`
      : diff < 0
      ? `Grace Period (Day ${Math.min(3, Math.abs(diff))}/3)`
      : diff === 0
      ? "Ends Today"
      : `${diff} Days Left`;

  return (
    <div className={cn("px-2 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1", pillClass)}>
      <span>{text}</span>
    </div>
  );
}

export function UserInternFields({ mentors, mentorId, onMentorChange, selectedUser }: Props) {
  const profile = selectedUser?.internProfile;
  return (
    <div className="rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3 grid gap-2.5 mt-1">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Intern Profile</div>
        {selectedUser && <InternStatusPill user={selectedUser} />}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Program *</label>
          <select
            name="program"
            className="h-8 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2 text-xs outline-none"
            defaultValue={profile?.program ?? "MAGANG"}
          >
            <option value="MAGANG">Magang</option>
            <option value="PKL">PKL</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-zinc-500">Institusi *</label>
          <Input
            name="institution"
            defaultValue={profile?.institution ?? ""}
            placeholder="School/university name"
            className="h-8 text-xs"
            required
          />
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-zinc-500">Start Date *</label>
          <Input name="startDate" type="date" defaultValue={formatInputDate(profile?.startDate)} className="h-8 text-xs" required />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-zinc-500">End Date *</label>
          <Input name="endDate" type="date" defaultValue={formatInputDate(profile?.endDate)} className="h-8 text-xs" required />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Mentor</label>
        <input type="hidden" name="mentorId" value={mentorId} />
        <Combobox
          options={[
            { value: "", label: "No mentor assigned" },
            ...mentors.map((m) => ({ value: m.id, label: m.name })),
          ]}
          value={mentorId}
          onChange={onMentorChange}
          placeholder="Select mentor"
          searchPlaceholder="Search mentor..."
        />
      </div>
    </div>
  );
}
