"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import {
  createCalendarEventAction,
  deleteCalendarEventAction,
  updateCalendarEventAction,
} from "./actions";
import type { ExistingEvent, Studio } from "./_components/calendar-types";
import {
  CalendarEventFields,
  type CalendarEventFormState,
} from "./_components/calendar-event-fields";

type Props = {
  studios: Studio[];
  monthKey: string;
  existingEvent?: ExistingEvent;
  mode?: "add" | "edit";
};

function createInitialState(monthKey: string, existingEvent?: ExistingEvent): CalendarEventFormState {
  return {
    type: existingEvent?.type ?? "NATIONAL_HOLIDAY",
    title: existingEvent?.title ?? "",
    startDate: existingEvent?.startDate ?? monthKey + "-01",
    endDate: existingEvent?.endDate ?? monthKey + "-01",
    studioId: existingEvent?.studioId ?? "",
    isReplacementRequired: existingEvent?.isReplacementRequired ?? false,
    replacementDate: existingEvent?.replacementDate ?? "",
    isFinalHoliday: existingEvent?.isFinalHoliday ?? false,
    note: existingEvent?.note ?? "",
  };
}

export function CalendarEventFormClient({ studios, monthKey, existingEvent, mode = "add" }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [form, setForm] = useState<CalendarEventFormState>(() =>
    createInitialState(monthKey, existingEvent),
  );

  function resetForm() {
    if (mode === "add") {
      setForm(createInitialState(monthKey));
    }
    setError("");
    setDeleteConfirm(false);
  }

  function handleSubmit() {
    if (!form.title.trim()) return void setError("Judul event wajib diisi.");
    if (!form.startDate || !form.endDate) return void setError("Tanggal mulai dan selesai wajib diisi.");
    if (form.startDate > form.endDate) return void setError("Tanggal mulai tidak boleh setelah tanggal selesai.");

    const input = {
      type: form.type,
      title: form.title,
      startDate: form.startDate,
      endDate: form.endDate,
      studioId: form.type === "NATIONAL_HOLIDAY" ? null : form.studioId || null,
      isReplacementRequired: form.isReplacementRequired,
      replacementDate: form.isReplacementRequired ? form.replacementDate : null,
      isFinalHoliday: form.isFinalHoliday,
      note: form.note || null,
    };

    startTransition(async () => {
      try {
        if (mode === "edit" && existingEvent) {
          await updateCalendarEventAction(existingEvent.id, input);
        } else {
          await createCalendarEventAction(input);
        }
        setOpen(false);
        resetForm();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
      }
    });
  }

  function handleDelete() {
    if (!existingEvent) return;
    startTransition(async () => {
      try {
        await deleteCalendarEventAction(existingEvent.id);
        setOpen(false);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Gagal menghapus event.");
      }
    });
  }

  return (
    <>
      {mode === "edit" ? (
        <button
          onClick={() => setOpen(true)}
          className="shrink-0 rounded p-1 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
          aria-label="Edit event"
        >
          <Pencil className="size-3.5" />
        </button>
      ) : (
        <Button size="sm" className="w-full" onClick={() => setOpen(true)}>
          <Plus className="size-4 mr-1" />
          Add Event
        </Button>
      )}

      <FormDialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) resetForm();
        }}
        title={mode === "edit" ? "Edit Calendar Event" : "Add Calendar Event"}
        description={
          mode === "edit"
            ? "Modify the details of this event."
            : "Add a national holiday, joint leave, or studio event."
        }
        footer={
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            {mode === "edit" &&
              (!deleteConfirm ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-650 hover:text-red-700 hover:bg-red-50 mr-auto"
                  onClick={() => setDeleteConfirm(true)}
                  disabled={isPending}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              ) : (
                <div className="flex items-center gap-2 mr-auto">
                  <span className="text-xs text-red-650 font-medium">Are you sure?</span>
                  <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isPending}>
                    {isPending ? <LoadingSpinner size={14} /> : "Delete"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(false)}>
                    Cancel
                  </Button>
                </div>
              ))}
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isPending}>
              {isPending ? <LoadingSpinner size={16} /> : mode === "edit" ? "Save" : "Add"}
            </Button>
          </div>
        }
      >
        <CalendarEventFields
          form={form}
          studios={studios}
          error={error}
          onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
        />
      </FormDialog>
    </>
  );
}
