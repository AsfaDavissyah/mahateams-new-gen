"use client";

import { ArrowUpDown, FileText, Pencil, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabsContent } from "@/components/ui/tabs";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { MONTH_NAMES, type Member, type Payslip, type Studio } from "./payslip-types";

type Props = {
  studio: Studio;
  members: Member[];
  payslips: Payslip[];
  sortField: string;
  sortAsc: boolean;
  deletingId: string | null;
  onSort: (field: string) => void;
  onEdit: (payslip: Payslip) => void;
  onDelete: (id: string) => void;
};

/** Tab panel listing published and draft payslips for a single studio. */
export function PayslipTableTab({
  studio,
  members,
  payslips,
  sortField,
  sortAsc,
  deletingId,
  onSort,
  onEdit,
  onDelete,
}: Props) {
  const studioMembers = members.filter((member) => member.defaultStudioId === studio.id);
  const rawStudioPayslips = payslips.filter((payslip) => payslip.user.defaultStudioId === studio.id);

  const sortedStudioPayslips = [...rawStudioPayslips].sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";

    if (sortField === "name") {
      aVal = a.user.name.toLowerCase();
      bVal = b.user.name.toLowerCase();
    } else if (sortField === "period") {
      aVal = a.year * 100 + a.month;
      bVal = b.year * 100 + b.month;
    }

    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });

  return (
    <TabsContent value={studio.id}>
      <div className="mb-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-300">
        {studioMembers.length} active Team in {studio.name}. {sortedStudioPayslips.length} payslips have been published.
      </div>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
        <DataTable<Payslip>
          data={sortedStudioPayslips}
          rowKey={(p) => p.id}
          emptyTitle="No payslips have been published yet."
          columns={[
            {
              header: (
                <button
                  type="button"
                  onClick={() => onSort("name")}
                  className="flex items-center gap-1 cursor-pointer select-none hover:text-zinc-950 dark:hover:text-zinc-50"
                >
                  Member Name <ArrowUpDown className="size-3 text-zinc-400" />
                </button>
              ),
              className: "font-medium text-zinc-950 dark:text-zinc-50",
              cell: (p) => p.user.name,
            },
            {
              header: (
                <button
                  type="button"
                  onClick={() => onSort("period")}
                  className="flex items-center gap-1 cursor-pointer select-none hover:text-zinc-950 dark:hover:text-zinc-50"
                >
                  Period <ArrowUpDown className="size-3 text-zinc-400" />
                </button>
              ),
              cell: (p) => `${MONTH_NAMES[p.month - 1]} ${p.year}`,
            },
            {
              header: "Action",
              headClassName: "text-right",
              className: "text-right",
              cell: (p) => (
                <div className="flex items-center justify-end gap-2">
                  {p.hasPdf || p.pdfDataUrl ? (
                    <Button
                      size="icon"
                      variant="outline"
                      title="View PDF"
                      onClick={() => window.open(`/payslip/${p.id}`, "_blank")}
                    >
                      <FileText className="size-4" />
                    </Button>
                  ) : null}
                  <Button size="icon" variant="outline" title="Edit Payslip" onClick={() => onEdit(p)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    title="Print Payslip"
                    onClick={() => window.open(`/payslip/${p.id}`, "_blank")}
                  >
                    <Printer className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    disabled={deletingId === p.id}
                    className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                    title="Delete Payslip"
                    onClick={() => onDelete(p.id)}
                  >
                    {deletingId === p.id ? <LoadingSpinner size={16} /> : <Trash2 className="size-4" />}
                  </Button>
                </div>
              ),
            },
          ] satisfies DataTableColumn<Payslip>[]}
        />
      </div>
    </TabsContent>
  );
}
