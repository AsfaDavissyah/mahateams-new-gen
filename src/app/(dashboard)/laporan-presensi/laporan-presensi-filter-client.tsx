"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { RangePicker } from "@/components/shared/filters/range-picker";
import { ATTENDANCE_STATUS_LABEL } from "@/lib/attendance/attendance-report";

function defaultFromKey() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

function defaultToKey() {
  const now = new Date();
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return last.toISOString().slice(0, 10);
}

type Props = {
  initialFrom: string;
  initialTo: string;
  initialStatus: string;
  filterableStatuses: readonly string[];
};

export function LaporanPresensiFilterClient({
  initialFrom,
  initialTo,
  initialStatus,
  filterableStatuses,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilter = (newStatus: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", newStatus);
    router.push(`/laporan-presensi?${params.toString()}`);
  };

  const hasActiveFilters =
    initialFrom !== defaultFromKey() ||
    initialTo !== defaultToKey() ||
    initialStatus !== "ALL";

  const resetFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("from");
    params.delete("to");
    params.delete("fromMonth");
    params.delete("toMonth");
    params.delete("status");
    router.push(`/laporan-presensi?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-end gap-3 flex-1">
      <div className="grid gap-1.5">
        <label htmlFor="report-range" className="text-sm font-medium">
          Periode
        </label>
        <RangePicker
          from={initialFrom}
          to={initialTo}
          onChange={({ from, to }) => {
            if (!from || !to) return;
            const params = new URLSearchParams(searchParams.toString());
            params.set("from", from);
            params.set("to", to);
            router.push(`/laporan-presensi?${params.toString()}`);
          }}
        />
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="report-status" className="text-sm font-medium">
          Detail Status
        </label>
        <select
          id="report-status"
          name="status"
          value={initialStatus}
          onChange={(e) => updateFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-3 text-sm focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="ALL">All Statuses</option>
          {filterableStatuses.map((item) => (
            <option key={item} value={item}>
              {ATTENDANCE_STATUS_LABEL[item]}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="h-9 px-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Reset Filter
        </button>
      )}
    </div>
  );
}
