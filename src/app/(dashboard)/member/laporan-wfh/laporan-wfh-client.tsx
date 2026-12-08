"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Calendar, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/shared/card/stat-card";
import { deleteOwnJournalAction } from "./actions";
import { computeWfhStats, getWfhErrorMessage, type WfhRecord } from "./_components/wfh-helpers";
import { WfhJournalListCard } from "./_components/wfh-journal-list-card";
import { WfhEditDialog } from "./_components/wfh-edit-dialog";

type Props = {
  initialRecords: WfhRecord[];
  monthKey: string;
  monthOptions: { key: string; label: string }[];
  monthLabel: string;
};

const PAGE_SIZE = 10;

export function LaporanWfhClient({ initialRecords, monthKey, monthOptions, monthLabel }: Props) {
  const [records, setRecords] = useState<WfhRecord[]>(initialRecords);
  const [editingRecord, setEditingRecord] = useState<WfhRecord | null>(null);
  const [editRevision, setEditRevision] = useState(0);
  const [selectedDate, setSelectedDate] = useState("");
  const [page, setPage] = useState(1);

  const stats = useMemo(() => computeWfhStats(records), [records]);

  const filteredRecords = useMemo(() => {
    if (!selectedDate) return records;
    return records.filter((r) => r.attendanceDate.split("T")[0] === selectedDate);
  }, [records, selectedDate]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    return filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  }, [filteredRecords, page, totalPages]);

  const handleDelete = async (recordId: string) => {
    if (!confirm("Are you sure you want to delete the journal for this date? The work plan and report will be cleared.")) return;
    try {
      const res = await deleteOwnJournalAction(recordId);
      if (res.success) {
        toast.success(res.message);
        setRecords((prev) =>
          prev.map((r) => (r.id === recordId ? { ...r, wfhPlan: null, wfhReport: null } : r)),
        );
      } else {
        toast.error("Failed to delete journal.");
      }
    } catch (err: unknown) {
      toast.error(getWfhErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-none border-zinc-200 dark:border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
            <Calendar className="size-4 text-blue-700 dark:text-blue-400" />
            Work Journal Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              <form method="GET" className="flex items-end gap-2">
                <div className="grid gap-1">
                  <label className="text-[11px] font-medium text-zinc-500">Select Month</label>
                  <select
                    name="month"
                    defaultValue={monthKey}
                    className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-3 text-sm focus:outline-none"
                  >
                    {monthOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit">Show Month</Button>
              </form>

              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-zinc-500">Pick Date</label>
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-40 text-xs border-zinc-200 dark:border-zinc-800"
                  />
                  {selectedDate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedDate("");
                        setPage(1);
                      }}
                      className="h-9 text-xs"
                    >
                      Reset Date
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Work Days" value={stats.totalWorking} icon={Calendar} />
        <StatCard label="Completed Journals" value={stats.completed} icon={CheckCircle} tone="emerald" />
        <StatCard
          label="Missing/Unfilled"
          value={stats.missing}
          icon={AlertCircle}
          tone={stats.missing > 0 ? "amber" : "default"}
        />
      </div>

      <WfhJournalListCard
        monthLabel={monthLabel}
        totalFiltered={filteredRecords.length}
        paginatedRecords={paginatedRecords}
        page={page}
        pageSize={PAGE_SIZE}
        totalPages={totalPages}
        onPageChange={setPage}
        onEdit={(record) => {
          setEditingRecord(record);
          setEditRevision((r) => r + 1);
        }}
        onDelete={handleDelete}
      />

      <WfhEditDialog
        key={editingRecord ? `${editingRecord.id}-${editRevision}` : "empty-wfh"}
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSaved={(recordId, wfhPlan, wfhReport) =>
          setRecords((prev) => prev.map((r) => (r.id === recordId ? { ...r, wfhPlan, wfhReport } : r)))
        }
      />
    </div>
  );
}
