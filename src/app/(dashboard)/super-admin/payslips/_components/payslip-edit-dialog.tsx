"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { updatePayslipAction } from "../actions";
import { MONTH_NAMES, readPdfPayload, type Payslip } from "./payslip-types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payslip: Payslip | null;
  onUpdated: (updated: Payslip) => void;
};

/** Modal dialog to update payslip notes or replace its PDF attachment. */
export function PayslipEditDialog({ open, onOpenChange, payslip, onUpdated }: Props) {
  const [editNotes, setEditNotes] = useState(payslip?.notes || "");
  const [editPdfFile, setEditPdfFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!payslip) return;

    startTransition(async () => {
      try {
        const pdfData = editPdfFile ? await readPdfPayload(editPdfFile) : null;
        const updated = await updatePayslipAction(payslip.id, {
          basicSalary: payslip.basicSalary,
          allowances: payslip.allowances,
          deductions: payslip.deductions,
          notes: editNotes,
          pdfFile: pdfData,
        });

        onUpdated({
          ...payslip,
          basicSalary: updated.basicSalary,
          allowances: updated.allowances,
          deductions: updated.deductions,
          netSalary: updated.netSalary,
          notes: updated.notes,
          pdfFileName: updated.pdfFileName,
          hasPdf: updated.hasPdf,
          pdfDataUrl: null,
        });
        toast.success("Payslip successfully updated.");
        onOpenChange(false);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to update payslip.");
      }
    });
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Payslip"
      description="Modify salary details, notes, or payslip PDF attachment for the team member."
      footer={
        payslip ? (
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <SubmitButton
              form="edit-payslip-form"
              pending={isPending}
              loadingText="Saving..."
              className="bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
            >
              Save
            </SubmitButton>
          </>
        ) : undefined
      }
    >
      {payslip && (
        <form id="edit-payslip-form" onSubmit={handleEdit} className="space-y-4 py-2">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-zinc-500">Member Name</p>
            <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{payslip.user.name}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-zinc-500">Period</p>
            <p className="text-sm font-medium text-zinc-850 dark:text-zinc-200">
              {MONTH_NAMES[payslip.month - 1]} {payslip.year}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="editNotes">Notes (Optional)</Label>
            <Textarea
              id="editNotes"
              placeholder="Payslip notes"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="editPdfFile">Upload/Replace Payslip PDF</Label>
            <Input
              id="editPdfFile"
              type="file"
              accept="application/pdf"
              onChange={(e) => setEditPdfFile(e.target.files?.[0] ?? null)}
            />
            {payslip.pdfFileName ? (
              <p className="text-[10px] text-zinc-500">
                Current file: <span className="font-semibold">{payslip.pdfFileName}</span>
              </p>
            ) : (
              <p className="text-[10px] text-amber-600 dark:text-amber-500 font-semibold">
                No payslip PDF attached yet (status: Draft).
              </p>
            )}
          </div>
        </form>
      )}
    </FormDialog>
  );
}
