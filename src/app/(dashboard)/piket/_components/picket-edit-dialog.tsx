"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { updateUserPicketDayAction } from "../actions";

export type PicketMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  memberStatus: string;
  picketDay: string | null;
  defaultStudioId: string | null;
  defaultStudio?: {
    id: string;
    name: string;
  } | null;
  currentMood?: string;
};

export const PICKET_DAYS = [
  { key: "SENIN", label: "Monday" },
  { key: "SELASA", label: "Tuesday" },
  { key: "RABU", label: "Wednesday" },
  { key: "KAMIS", label: "Thursday" },
  { key: "JUMAT", label: "Friday" },
  { key: "SABTU", label: "Saturday" },
  { key: "MINGGU", label: "Sunday" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: PicketMember | null;
};

/** Modal dialog for assigning or editing a staff member's weekly picket days. */
export function PicketEditDialog({ open, onOpenChange, member }: Props) {
  const [selectedDays, setSelectedDays] = useState<string[]>(() =>
    member?.picketDay && member.picketDay.trim() !== ""
      ? member.picketDay.split(",").map((d) => d.trim().toUpperCase())
      : [],
  );
  const [isPending, startTransition] = useTransition();

  function handleToggleDay(dayKey: string) {
    setSelectedDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey],
    );
  }

  function handleSave() {
    if (!member) return;
    const newValue = selectedDays.length > 0 ? selectedDays.join(",") : null;

    startTransition(async () => {
      try {
        const res = await updateUserPicketDayAction(member.id, newValue);
        if (res.success) {
          toast.success(`Picket schedule for ${member.name} updated successfully.`);
          onOpenChange(false);
        }
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to update picket schedule.");
      }
    });
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Manage Staff Picket Days"
      description={`Set picket days for ${member?.name ?? ""} (Studio ${member?.defaultStudio?.name ?? "-"}).`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isPending} className="bg-blue-700 hover:bg-blue-800 text-white">
            {isPending && <LoadingSpinner size={14} />}
            {isPending ? "Saving..." : "Save Schedule"}
          </Button>
        </>
      }
    >
      <div className="py-4 space-y-3">
        <p className="text-xs text-zinc-500 mb-1">Select picket days as required by the studio.</p>
        <div className="grid grid-cols-2 gap-3">
          {PICKET_DAYS.map((day) => (
            <label
              key={day.key}
              className="flex items-center gap-3 p-2 rounded-lg border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 cursor-pointer text-sm"
            >
              <input
                type="checkbox"
                checked={selectedDays.includes(day.key)}
                onChange={() => handleToggleDay(day.key)}
                className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700 text-blue-600 focus:ring-blue-500"
              />
              <span>{day.label}</span>
            </label>
          ))}
        </div>
      </div>
    </FormDialog>
  );
}
