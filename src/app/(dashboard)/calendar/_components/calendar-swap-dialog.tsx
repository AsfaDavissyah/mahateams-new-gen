"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { deleteCalendarEventAction, deleteSwappedHolidayAction, swapHolidayAction } from "../actions";
import type { CalendarEvent, Studio } from "./calendar-types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studios: Studio[];
  initialStudioId: string;
  initialDateStr: string;
  initialHolidayName: string;
  activeSwaps: CalendarEvent[];
};

/** Modal dialog for Super Admins to transfer/swap holidays or remove events on a clicked date. */
export function CalendarSwapDialog({
  open,
  onOpenChange,
  studios,
  initialStudioId,
  initialDateStr,
  initialHolidayName,
  activeSwaps,
}: Props) {
  const [studioId, setStudioId] = useState(initialStudioId);
  const [holidayName, setHolidayName] = useState(initialHolidayName);
  const [originalDate, setOriginalDate] = useState(initialDateStr);
  const [newDate, setNewDate] = useState(initialDateStr);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  function finishAndReload(message: string) {
    setSuccess(message);
    setTimeout(() => {
      onOpenChange(false);
      window.location.reload();
    }, 1500);
  }

  function handleDeleteEvent(ev: CalendarEvent) {
    const isSwap = ev.type === "REPLACEMENT_WORKDAY" || ev.type === "COMPANY_LEAVE";
    const msg = isSwap
      ? "Are you sure you want to delete this holiday transfer? All related replacement workdays and holiday schedules will be cancelled."
      : "Are you sure you want to delete this holiday/event?";
    if (!confirm(msg)) return;

    startTransition(async () => {
      try {
        if (isSwap) {
          await deleteSwappedHolidayAction(ev.id);
          finishAndReload("Holiday transfer deleted successfully!");
        } else {
          await deleteCalendarEventAction(ev.id);
          finishAndReload("Holiday/event deleted successfully!");
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "An error occurred while deleting.");
      }
    });
  }

  function handleSubmit() {
    if (!holidayName.trim()) return void setError("Holiday name is required.");
    if (!originalDate || !newDate) return void setError("Both dates are required.");
    if (originalDate === newDate) return void setError("Original date and new date cannot be the same.");

    startTransition(async () => {
      try {
        await swapHolidayAction({ studioId: studioId || null, holidayName, originalDate, newDate });
        finishAndReload("Holiday transferred/swapped successfully!");
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "An error occurred while processing.");
      }
    });
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Swap / Transfer Holiday"
      description="Transfer a national holiday or joint leave to another date. The original date becomes a Replacement Workday and the new date becomes a Company Joint Leave."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isPending}
            className="bg-blue-700 hover:bg-blue-800 text-white dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {isPending ? (
              <>
                <LoadingSpinner size={16} className="mr-1.5" />
                Processing...
              </>
            ) : (
              "Transfer"
            )}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 py-2">
        <div className="grid gap-1.5">
          <Label>Branch Studio</Label>
          <Select value={studioId || "__global__"} onValueChange={(v) => setStudioId(v === "__global__" || !v ? "" : v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select studio or leave global">
                {(val) => (val === "__global__" || !val ? "🌐 All Studios (Global)" : studios.find((s) => s.id === val)?.name || val)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__global__">🌐 All Studios (Global)</SelectItem>
              {studios.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="swap-name">Original Holiday Name</Label>
          <Input id="swap-name" placeholder="Example: Islamic New Year" value={holidayName} onChange={(e) => setHolidayName(e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="swap-orig">Original Holiday Date</Label>
            <Input id="swap-orig" type="date" value={originalDate} onChange={(e) => setOriginalDate(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="swap-new">New Holiday Date</Label>
            <Input id="swap-new" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 px-3 py-2.5 text-xs text-red-700 dark:text-red-400">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-400">
            {success}
          </div>
        )}

        {activeSwaps.length > 0 && (
          <div className="space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-4 mt-2">
            <Label className="text-xs font-semibold text-zinc-550 uppercase tracking-wider">
              Active Holidays / Events on this Day
            </Label>
            <div className="space-y-1.5">
              {activeSwaps.map((ev) => {
                const isSwap = ev.type === "REPLACEMENT_WORKDAY" || ev.type === "COMPANY_LEAVE";
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                  >
                    <div className="flex-1 min-w-0 pr-2 text-left">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">{ev.title}</p>
                      <p className="text-[10px] text-zinc-500 truncate">
                        {ev.studio ? `Studio: ${ev.studio.name}` : "All Studios (Global)"}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-red-650 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 shrink-0"
                      title={isSwap ? "Delete Holiday Transfer" : "Delete Holiday / Event"}
                      onClick={() => handleDeleteEvent(ev)}
                      disabled={isPending}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </FormDialog>
  );
}
