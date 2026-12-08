"use client";

import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { bulkGeneratePayslipsAction } from "../actions";
import { MONTH_NAMES } from "./payslip-types";

type Props = {
  activeStudioId: string;
  activeStudioName: string;
};

/** Modal dialog for bulk-generating draft payslips per studio and period. */
export function PayslipBulkDialog({ activeStudioId, activeStudioName }: Props) {
  const [open, setOpen] = useState(false);
  const [bulkMonth, setBulkMonth] = useState(new Date().getMonth() + 1);
  const [bulkYear, setBulkYear] = useState(new Date().getFullYear());
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !confirm(
        `Are you sure you want to generate default payslips for all TEAM staff in studio ${activeStudioName} for ${MONTH_NAMES[bulkMonth - 1]} ${bulkYear}?`,
      )
    ) {
      return;
    }

    startTransition(async () => {
      try {
        const res = await bulkGeneratePayslipsAction(bulkMonth, bulkYear, activeStudioId);
        toast.success(`Success! ${res.generatedCount} new payslips successfully generated.`);
        setOpen(false);
        window.location.reload();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to generate bulk payslips.");
      }
    });
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
      >
        <RefreshCw className="size-4" />
        Bulk Generate
      </Button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Bulk Generate Payslips"
        description="Create bulk empty payslips for a specific period for all active TEAM staff in this studio."
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
              Batal
            </Button>
            <SubmitButton
              form="bulk-payslip-form"
              pending={isPending}
              loadingText="Memproses..."
              className="bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
            >
              Generate
            </SubmitButton>
          </>
        }
      >
        <form id="bulk-payslip-form" onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bulkMonth">Month</Label>
              <select
                id="bulkMonth"
                className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-950 dark:focus:ring-zinc-100"
                value={bulkMonth}
                onChange={(e) => setBulkMonth(Number(e.target.value))}
              >
                {MONTH_NAMES.map((name, i) => (
                  <option key={i} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bulkYear">Tahun</Label>
              <select
                id="bulkYear"
                className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-950 dark:focus:ring-zinc-100"
                value={bulkYear}
                onChange={(e) => setBulkYear(Number(e.target.value))}
              >
                {[bulkYear - 1, bulkYear, bulkYear + 1].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </FormDialog>
    </>
  );
}
