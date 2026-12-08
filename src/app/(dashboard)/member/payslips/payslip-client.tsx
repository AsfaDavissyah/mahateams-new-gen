"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { Printer } from "lucide-react";

type Payslip = {
  id: string;
  month: number;
  year: number;
  notes: string | null;
  pdfFileName?: string | null;
  pdfDataUrl?: string | null;
  createdAt: Date;
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export function MemberPayslipClient({
  initialPayslips,
}: {
  initialPayslips: Payslip[];
}) {
  const [payslips] = useState<Payslip[]>(initialPayslips);

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 font-sans">Payslip History</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          View your payslip documents and print them independently.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
        <DataTable<Payslip>
          data={payslips}
          rowKey={(p) => p.id}
          emptyTitle="No payslip data issued for you yet."
          columns={[
            {
              header: "Period",
              className: "font-medium text-zinc-900 dark:text-zinc-100",
              cell: (p) => `${MONTH_NAMES[p.month - 1]} ${p.year}`,
            },
            {
              header: "Notes",
              className: "max-w-[320px] text-sm text-zinc-600 dark:text-zinc-300",
              cell: (p) => p.notes || "-",
            },
            {
              header: "File",
              className: "text-sm text-zinc-600 dark:text-zinc-300",
              cell: (p) => p.pdfFileName || "Payslip PDF",
            },
            {
              header: "Print",
              className: "text-right",
              cell: (p) => (
                <Button
                  size="icon"
                  variant="outline"
                  title="Print Payslip"
                  onClick={() => window.open(`/payslip/${p.id}`, "_blank")}
                >
                  <Printer className="size-4" />
                </Button>
              ),
            },
          ] satisfies DataTableColumn<Payslip>[]}
        />
      </div>
    </div>
  );
}
