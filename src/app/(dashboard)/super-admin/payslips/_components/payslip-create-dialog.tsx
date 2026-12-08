"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { createPayslip } from "../actions";
import { MONTH_NAMES, readPdfPayload, type Member, type Payslip } from "./payslip-types";

type Props = {
  members: Member[];
  activeStudioId: string;
  onCreated: (payslip: Payslip) => void;
};

const selectClass =
  "w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-950 dark:focus:ring-zinc-100";

/** Modal dialog to create and upload a new member payslip PDF. */
export function PayslipCreateDialog({ members, activeStudioId, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [notes, setNotes] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const memberOptions = members
    .filter((m) => m.defaultStudioId === activeStudioId)
    .map((m) => ({ value: m.id, label: m.name }));

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMemberId) return void toast.error("Please select a member first.");
    if (!pdfFile) return void toast.error("PDF payslip must be uploaded.");

    const file = pdfFile;
    startTransition(async () => {
      try {
        const pdfData = await readPdfPayload(file);
        const newPayslip = await createPayslip({
          userId: selectedMemberId,
          month,
          year,
          basicSalary: 0,
          allowances: 0,
          deductions: 0,
          notes,
          pdfFile: pdfData,
        });
        const member = members.find((m) => m.id === selectedMemberId);
        onCreated({
          ...newPayslip,
          user: {
            name: member?.name || "",
            email: member?.email || "",
            defaultStudioId: member?.defaultStudioId ?? null,
          },
        });
        toast.success("Payslip successfully sent to member.");
        setOpen(false);
        setSelectedMemberId("");
        setNotes("");
        setPdfFile(null);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to create payslip.");
      }
    });
  }

  return (
    <>
      <Button
        className="bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:opacity-90 flex items-center gap-2"
        onClick={() => setOpen(true)}
      >
        <Plus className="size-4" />
        Create Payslip
      </Button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Create New Payslip"
        description="Enter payslip details for the team member in this studio. The member will receive an automatic notification."
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <SubmitButton
              form="create-payslip-form"
              pending={isPending}
              loadingText="Sending..."
              className="bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
            >
              Send Payslip
            </SubmitButton>
          </>
        }
      >
        <form id="create-payslip-form" onSubmit={handleCreate} className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Select Member</Label>
            <Combobox
              options={memberOptions}
              value={selectedMemberId}
              onChange={setSelectedMemberId}
              placeholder="Select Member..."
              searchPlaceholder="Search member..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="month">Month</Label>
              <select id="month" className={selectClass} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTH_NAMES.map((name, i) => (
                  <option key={i} value={i + 1}>{name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <select id="year" className={selectClass} value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {[year - 1, year, year + 1].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea id="notes" placeholder="e.g. Performance bonus, lateness 3x" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pdfFile">Upload Payslip PDF</Label>
            <Input id="pdfFile" type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)} />
            <p className="text-xs text-zinc-500">PDF max 2MB. File will appear on My Payslip page.</p>
          </div>
        </form>
      </FormDialog>
    </>
  );
}
