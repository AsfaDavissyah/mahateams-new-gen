"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { createPlacementAction, updatePlacementAction } from "../actions";
import {
  formatDateForInput,
  normalizePlacement,
  type ExtendedUser,
  type Placement,
  type StudioOption,
} from "./placement-types";
import { PlacementMemberPicker } from "./placement-member-picker";

type Props = {
  mode: "add" | "edit";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  users: ExtendedUser[];
  studios: StudioOption[];
  editingPlacement?: Placement | null;
  onSaved: (mode: "add" | "edit", placement: Placement) => void;
};

const selectClass =
  "h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none";

/** Unified modal dialog for adding a new member placement or editing an active one. */
export function PlacementFormDialog({
  mode,
  open,
  onOpenChange,
  users,
  studios,
  editingPlacement,
  onSaved,
}: Props) {
  const isEdit = mode === "edit";
  const [isPending, startTransition] = useTransition();
  const [homeStudioFilter, setHomeStudioFilter] = useState("ALL");
  const [userId, setUserId] = useState("");
  const [studioId, setStudioId] = useState(editingPlacement?.studioId ?? "");
  const [startDate, setStartDate] = useState(
    editingPlacement ? formatDateForInput(editingPlacement.startDate) : "",
  );
  const [endDate, setEndDate] = useState(
    editingPlacement ? formatDateForInput(editingPlacement.endDate) : "",
  );
  const [reason, setReason] = useState(editingPlacement?.reason ?? "");
  const [error, setError] = useState("");

  const selectedAddUser = useMemo(
    () => users.find((u) => u.id === userId) ?? null,
    [users, userId],
  );
  const editHomeStudioId = useMemo(() => {
    if (!editingPlacement) return "";
    return users.find((u) => u.id === editingPlacement.userId)?.defaultStudioId ?? "";
  }, [editingPlacement, users]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if ((!isEdit && !userId) || !studioId || !startDate) {
      setError("Please fill in all required fields.");
      return;
    }
    setError("");

    startTransition(async () => {
      const res = isEdit && editingPlacement
        ? await updatePlacementAction(editingPlacement.id, {
            userId: "",
            studioId,
            startDate,
            endDate: endDate || null,
            reason: reason || null,
          })
        : await createPlacementAction({
            userId,
            studioId,
            startDate,
            endDate: endDate || null,
            reason: reason || null,
          });

      if (res.success && res.placement) {
        onSaved(mode, normalizePlacement(res.placement));
        onOpenChange(false);
        if (!isEdit) {
          setUserId("");
          setStudioId("");
          setStartDate("");
          setEndDate("");
          setReason("");
        }
      } else {
        setError(res.error || (isEdit ? "Failed to update placement." : "Failed to create placement."));
      }
    });
  }

  const formId = isEdit ? "edit-placement-form" : "add-placement-form";
  const blockedStudioId = isEdit ? editHomeStudioId : selectedAddUser?.defaultStudioId;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit Active Placement" : "Add Member Placement"}
      description={
        isEdit
          ? `Update target studio, dates, or placement reason for ${editingPlacement?.user.name ?? ""}.`
          : "Assign a member to another branch studio for a specific period."
      }
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <SubmitButton form={formId} pending={isPending} loadingText={isEdit ? "Updating..." : "Saving..."}>
            {isEdit ? "Update Placement" : "Save Placement"}
          </SubmitButton>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <PlacementMemberPicker
          isEdit={isEdit}
          editingUserName={editingPlacement?.user.name}
          users={users}
          studios={studios}
          homeStudioFilter={homeStudioFilter}
          userId={userId}
          selectedUser={selectedAddUser}
          onHomeStudioFilterChange={setHomeStudioFilter}
          onUserIdChange={setUserId}
        />

        <div className="grid gap-1.5">
          <Label htmlFor={`${mode}-studio`}>Target Placement Studio *</Label>
          <select id={`${mode}-studio`} className={selectClass} value={studioId} onChange={(e) => setStudioId(e.target.value)} required>
            <option value="">Select Branch Studio</option>
            {studios.map((s) => {
              const isSameAsHome = blockedStudioId === s.id;
              return (
                <option key={s.id} value={s.id} disabled={isSameAsHome}>
                  {s.name} {isSameAsHome ? "(Member's Home Studio)" : ""}
                </option>
              );
            })}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor={`${mode}-start`}>Start Date *</Label>
            <Input id={`${mode}-start`} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${mode}-end`}>End Date (Optional)</Label>
            <Input id={`${mode}-end`} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`${mode}-reason`}>Notes / Reason for Placement</Label>
          <Input id={`${mode}-reason`} placeholder="e.g. Assigned to Bandung project" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>

        {error && (
          <p className="text-xs text-red-650 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded p-2.5 font-medium">
            {error}
          </p>
        )}
      </form>
    </FormDialog>
  );
}
