"use client";

import { Home } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TabsContent } from "@/components/ui/tabs";
import { TableCard } from "@/components/shared/card/table-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/data-table";
import { formatDate } from "@/lib/calendar/dates";
import { getMood } from "@/lib/signals/moods";
import type { DetailRecord } from "@/components/widgets/user-detail/user-detail-dialog";
import { LaporanPaginationFooter } from "./laporan-pagination-footer";

type Props = {
  records: DetailRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

/** Daily Work Journal tab panel showing morning plans and EOD reports. */
export function LaporanJournalsTab({ records, totalCount, page, pageSize, onPageChange }: Props) {
  return (
    <TabsContent value="journals">
      <TableCard
        title="Daily Work Journal (WFO & WFH)"
        description="Manage morning work plans and end-of-day reports of team members (Team & Intern)."
        icon={Home}
      >
        <DataTable<DetailRecord>
          data={records}
          rowKey={(item) => item.id}
          emptyTitle="No daily journals found for the selected filter."
          columns={[
            {
              header: "Name",
              className: "font-medium align-top pt-3",
              cell: (item) => {
                const mood = getMood(item.user.currentMood);
                return (
                  <div className="flex items-center gap-2">
                    <div
                      className={`size-8 rounded-full flex items-center justify-center text-lg shrink-0 border select-none ${mood.bgColor} ${mood.borderColor}`}
                      title={mood.label}
                    >
                      {mood.emoji}
                    </div>
                    <div>
                      <div className="text-zinc-900 dark:text-zinc-100">{item.user.name}</div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{item.user.email}</div>
                    </div>
                  </div>
                );
              },
            },
            {
              header: "Date",
              className: "align-top pt-3",
              cell: (item) => formatDate(item.attendanceDate),
            },
            {
              header: "Mode",
              className: "align-top pt-3",
              cell: (item) => (
                <Badge variant="outline" className="text-[10px]">
                  {item.workMode}
                </Badge>
              ),
            },
            {
              header: "Default Studio",
              className: "align-top pt-3",
              cell: (item) => item.ownerStudio.name,
            },
            {
              header: "Morning Work Plan",
              headClassName: "w-[30%]",
              className: "align-top pt-3 pb-3",
              cell: (item) =>
                item.workMode === "WFH" ? (
                  <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-2.5 text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                    {item.wfhPlan || "—"}
                  </div>
                ) : (
                  <span className="text-zinc-400 text-xs italic">WFO (No morning work plan)</span>
                ),
            },
            {
              header: "End-of-Day Report / Journal",
              headClassName: "w-[30%]",
              className: "align-top pt-3 pb-3",
              cell: (item) => (
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-2.5 text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                  {item.wfhReport || "—"}
                </div>
              ),
            },
          ] satisfies DataTableColumn<DetailRecord>[]}
        />
        <LaporanPaginationFooter
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={onPageChange}
        />
      </TableCard>
    </TabsContent>
  );
}
