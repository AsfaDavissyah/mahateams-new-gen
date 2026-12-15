"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Calendar as CalendarIcon, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { formatDate as formatSimpleDate } from "@/lib/calendar/dates";
import { restoreAccountAction } from "../actions";
import type { RestoreAccountOptions } from "./archived-account-types";
import type { ArchivedUser } from "./archived-accounts-table-card";
import { InternExtendDateField, getFutureDateKey } from "./intern-extend-date-field";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  intern: ArchivedUser | null;
  onRestored: (userId: string) => void;
};

/** Modal dialog allowing admins to extend an intern period or promote to Team. */
export function ReactivateInternDialog({ open, onOpenChange, intern, onRestored }: Props) {
  const [reactivateMode, setReactivateMode] = useState<"EXTEND" | "PROMOTE">("EXTEND");
  const [newEndDate, setNewEndDate] = useState<string>(() => getFutureDateKey(1));
  const [modalError, setModalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    if (!intern) return;
    setModalError(null);

    if (reactivateMode === "EXTEND") {
      if (!newEndDate) return void setModalError("Please specify a new internship end date.");
      const todayStr = new Date().toISOString().split("T")[0];
      if (newEndDate <= todayStr) return void setModalError("The new internship end date must be in the future.");
    }

    startTransition(async () => {
      try {
        const options: RestoreAccountOptions =
          reactivateMode === "EXTEND"
            ? { actionType: "EXTEND_INTERNSHIP", newEndDate }
            : { actionType: "PROMOTE_TO_TEAM" };

        const res = await restoreAccountAction(intern.id, options);
        if (res.success) {
          onRestored(intern.id);
          onOpenChange(false);
        }
      } catch (err: unknown) {
        setModalError(err instanceof Error ? err.message : "Failed to reactivate account.");
      }
    });
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reactivate Intern Account"
      description="This intern account was previously inactivated because their internship period completed. Select how to reactivate this account to prevent automated deactivation tomorrow."
      footer={
        <>
          <Button variant="outline" size="sm" disabled={isPending} onClick={() => onOpenChange(false)} className="text-xs">
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={isPending}
            onClick={handleConfirm}
            className={`text-xs font-semibold ${
              reactivateMode === "PROMOTE" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {isPending && <LoadingSpinner size={14} />}
            {isPending ? "Reactivating..." : reactivateMode === "PROMOTE" ? "Promote & Reactivate" : "Extend & Reactivate"}
          </Button>
        </>
      }
    >
      {intern && (
        <div className="space-y-4 py-2">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{intern.name}</span>
              <Badge
                variant="outline"
                className="text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
              >
                {intern.accountStatus}
              </Badge>
            </div>
            <div className="text-[11px] text-zinc-500 space-y-0.5">
              <p>
                {intern.email} {intern.defaultStudio?.name ? `• Studio ${intern.defaultStudio.name}` : ""}
              </p>
              {intern.internProfile && (
                <p className="text-zinc-700 dark:text-zinc-300 font-medium">
                  {intern.internProfile.program} ({intern.internProfile.institution}) • Ended on:{" "}
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">{formatSimpleDate(intern.internProfile.endDate)}</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                {
                  mode: "EXTEND" as const,
                  title: "Extend Period",
                  desc: "Set a new internship end date in the future.",
                  icon: <CalendarIcon className="size-3.5 text-indigo-600 dark:text-indigo-400" />,
                  activeClass: "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-500",
                },
                {
                  mode: "PROMOTE" as const,
                  title: "Promote to Team",
                  desc: "Convert account to permanent Staff / Team.",
                  icon: <UserCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />,
                  activeClass: "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500",
                },
              ]
            ).map((opt) => (
              <div
                key={opt.mode}
                role="button"
                tabIndex={0}
                onClick={() => setReactivateMode(opt.mode)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setReactivateMode(opt.mode);
                  }
                }}
                className={`p-3 rounded-lg border text-left transition-all flex flex-col justify-between gap-1.5 cursor-pointer select-none outline-none ${
                  reactivateMode === opt.mode
                    ? opt.activeClass
                    : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  {opt.icon}
                  <span>{opt.title}</span>
                </div>
                <p className="text-[10px] text-zinc-500 leading-tight">{opt.desc}</p>
              </div>
            ))}
          </div>

          {reactivateMode === "EXTEND" ? (
            <InternExtendDateField
              newEndDate={newEndDate}
              onChangeEndDate={(dateKey) => {
                setNewEndDate(dateKey);
                setModalError(null);
              }}
            />
          ) : (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-3 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-950 dark:text-emerald-100">
                <UserCheck className="size-4 text-emerald-600" />
                <span>Permanent Team Member Conversion</span>
              </div>
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                The member status will change from <strong>Intern</strong> to <strong>Staff / Team</strong>. This account will no longer have an expiration deadline and will not be tracked for intern deactivation.
              </div>
            </div>
          )}

          {modalError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}
        </div>
      )}
    </FormDialog>
  );
}
