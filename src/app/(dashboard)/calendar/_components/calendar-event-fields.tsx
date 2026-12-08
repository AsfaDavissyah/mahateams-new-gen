"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/shared/form/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EVENT_TYPES, type CalendarEventType, type Studio } from "./calendar-types";

export type CalendarEventFormState = {
  type: CalendarEventType;
  title: string;
  startDate: string;
  endDate: string;
  studioId: string;
  isReplacementRequired: boolean;
  replacementDate: string;
  isFinalHoliday: boolean;
  note: string;
};

type Props = {
  form: CalendarEventFormState;
  studios: Studio[];
  error: string;
  onPatch: (patch: Partial<CalendarEventFormState>) => void;
};

/** Field inputs inside the add/edit calendar event modal dialog. */
export function CalendarEventFields({ form, studios, error, onPatch }: Props) {
  return (
    <div className="grid gap-4 py-2">
      <FormField label="Event Type">
        <Select
          value={form.type}
          onValueChange={(val) => onPatch({ type: (val ?? "NATIONAL_HOLIDAY") as CalendarEventType })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EVENT_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <FormField label="Title" htmlFor="ev-title">
        <Input
          id="ev-title"
          placeholder="Example: Eid al-Fitr Holiday"
          value={form.title}
          onChange={(e) => onPatch({ title: e.target.value })}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Start Date" htmlFor="ev-start">
          <Input id="ev-start" type="date" value={form.startDate} onChange={(e) => onPatch({ startDate: e.target.value })} />
        </FormField>
        <FormField label="End Date" htmlFor="ev-end">
          <Input id="ev-end" type="date" value={form.endDate} onChange={(e) => onPatch({ endDate: e.target.value })} />
        </FormField>
      </div>

      {form.type !== "NATIONAL_HOLIDAY" && (
        <FormField label="Studio">
          <Select
            value={form.studioId || "__global__"}
            onValueChange={(v) => onPatch({ studioId: v === "__global__" || !v ? "" : v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select studio or leave global">
                {(val) => (val === "__global__" || !val ? "🌐 All Studios (Global)" : studios.find((s) => s.id === val)?.name || val)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__global__">🌐 All Studios (Global)</SelectItem>
              {studios.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      )}

      {(form.type === "COMPANY_LEAVE" || form.type === "REGULAR_OFF_DAY") && (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 p-3 grid gap-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="ev-replacement"
              checked={form.isReplacementRequired}
              onCheckedChange={(v) =>
                onPatch({
                  isReplacementRequired: !!v,
                  ...(v ? { isFinalHoliday: false } : {}),
                })
              }
            />
            <Label htmlFor="ev-replacement" className="cursor-pointer">
              Requires replacement workday
            </Label>
          </div>
          {form.isReplacementRequired && (
            <FormField label="Replacement Date" htmlFor="ev-repdate">
              <Input
                id="ev-repdate"
                type="date"
                value={form.replacementDate}
                onChange={(e) => onPatch({ replacementDate: e.target.value })}
              />
            </FormField>
          )}
        </div>
      )}

      {form.type !== "REPLACEMENT_WORKDAY" && form.type !== "STUDIO_EVENT" && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="ev-final"
            checked={form.isFinalHoliday}
            onCheckedChange={(v) =>
              onPatch({
                isFinalHoliday: !!v,
                ...(v ? { isReplacementRequired: false } : {}),
              })
            }
          />
          <Label htmlFor="ev-final" className="cursor-pointer">
            Final holiday (no replacement required)
          </Label>
        </div>
      )}

      <FormField label="Notes (optional)" htmlFor="ev-note">
        <Textarea
          id="ev-note"
          placeholder="Additional details..."
          value={form.note}
          onChange={(e) => onPatch({ note: e.target.value })}
          className="resize-none"
          rows={2}
        />
      </FormField>

      {error && <p className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
