"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/components/shared/form/form-dialog";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { updateOwnJournalAction } from "../actions";
import { formatWfhDate, getWfhErrorMessage, type WfhRecord } from "./wfh-helpers";

type Props = {
  record: WfhRecord | null;
  onClose: () => void;
  onSaved: (recordId: string, wfhPlan: string | null, wfhReport: string | null) => void;
};

/** Modal dialog for editing a member's own work plan or EOD report. */
export function WfhEditDialog({ record, onClose, onSaved }: Props) {
  const [planVal, setPlanVal] = useState(record?.wfhPlan || "");
  const [reportVal, setReportVal] = useState(record?.wfhReport || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSave() {
    if (!record) return;
    setIsSubmitting(true);
    try {
      const res = await updateOwnJournalAction(record.id, planVal, reportVal);
      if (res.success) {
        toast.success(res.message);
        onSaved(record.id, planVal.trim() || null, reportVal.trim() || null);
        onClose();
      } else {
        toast.error("Failed to update journal.");
      }
    } catch (err: unknown) {
      toast.error(getWfhErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <FormDialog
      open={!!record}
      onOpenChange={(open) => !open && onClose()}
      title="Edit Work Journal"
      description={`Update your work plan or report for ${record ? formatWfhDate(record.attendanceDate) : ""}.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSubmitting}
            className="bg-blue-700 hover:bg-blue-800 text-white dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {isSubmitting && <LoadingSpinner size={14} />}
            {isSubmitting ? "Saving..." : "Save Changes"}
          </Button>
        </>
      }
    >
      <div className="space-y-4 py-4">
        {record?.workMode === "WFH" && (
          <div className="space-y-2">
            <Label htmlFor="client-plan" className="text-xs font-semibold text-zinc-650 dark:text-zinc-400">
              Morning Work Plan
            </Label>
            <Textarea
              id="client-plan"
              placeholder="Write your morning work plan..."
              value={planVal}
              onChange={(e) => setPlanVal(e.target.value)}
              rows={4}
              className="resize-none border-zinc-200 dark:border-zinc-800 text-zinc-850 dark:text-zinc-200 focus-visible:ring-blue-500"
            />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="client-report" className="text-xs font-semibold text-zinc-650 dark:text-zinc-400">
            {record?.workMode === "WFH" ? "End-of-Day Report" : "WFO Journal / Report"}
          </Label>
          <Textarea
            id="client-report"
            placeholder={record?.workMode === "WFH" ? "Write your end-of-day report..." : "Write your WFO journal..."}
            value={reportVal}
            onChange={(e) => setReportVal(e.target.value)}
            rows={4}
            className="resize-none border-zinc-200 dark:border-zinc-800 text-zinc-850 dark:text-zinc-200 focus-visible:ring-blue-500"
          />
        </div>
      </div>
    </FormDialog>
  );
}
