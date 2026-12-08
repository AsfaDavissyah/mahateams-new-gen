"use client";

import { useMemo } from "react";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ExtendedUser, StudioOption } from "./placement-types";

type Props = {
  isEdit: boolean;
  editingUserName?: string;
  users: ExtendedUser[];
  studios: StudioOption[];
  homeStudioFilter: string;
  userId: string;
  selectedUser: ExtendedUser | null;
  onHomeStudioFilterChange: (value: string) => void;
  onUserIdChange: (value: string) => void;
};

/** Member selection block (filterable Combobox on add, read-only input on edit). */
export function PlacementMemberPicker({
  isEdit,
  editingUserName,
  users,
  studios,
  homeStudioFilter,
  userId,
  selectedUser,
  onHomeStudioFilterChange,
  onUserIdChange,
}: Props) {
  const userOptions = useMemo(() => {
    const filtered = homeStudioFilter === "ALL" ? users : users.filter((u) => u.defaultStudioId === homeStudioFilter);
    return filtered.map((u) => {
      const activePl = u.placements?.[0];
      const homeStudio = u.defaultStudio?.name ?? "No studio";
      return {
        value: u.id,
        label: activePl
          ? `${u.name} (${homeStudio}) — Placed at ${activePl.studio.name}`
          : `${u.name} — ${homeStudio}`,
      };
    });
  }, [users, homeStudioFilter]);

  if (isEdit) {
    return (
      <div className="grid gap-1.5">
        <Label>Member</Label>
        <Input value={editingUserName ?? ""} disabled className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500" />
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor="filter-home-studio" className="text-xs font-medium text-zinc-500">
          Filter by Member&apos;s Home Studio
        </Label>
        <select
          id="filter-home-studio"
          className="h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-xs outline-none"
          value={homeStudioFilter}
          onChange={(e) => {
            onHomeStudioFilterChange(e.target.value);
            onUserIdChange("");
          }}
        >
          <option value="ALL">All Home Studios</option>
          {studios.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-1.5">
        <Label>Member *</Label>
        <Combobox
          options={userOptions}
          value={userId}
          onChange={onUserIdChange}
          placeholder="Select Member"
          searchPlaceholder="Search member name..."
        />
        {selectedUser?.defaultStudio && (
          <p className="text-[11px] text-zinc-500">
            Home Studio:{" "}
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">{selectedUser.defaultStudio.name}</span>
          </p>
        )}
      </div>
    </>
  );
}
