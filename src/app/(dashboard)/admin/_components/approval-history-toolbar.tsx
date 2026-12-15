"use client";

import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import { SearchInput } from "@/components/shared/filters/search-input";
import { RangePicker } from "@/components/shared/filters/range-picker";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface HistoryFilterState {
  query: string;
  from?: string;
  to?: string;
  status: string;
}

export function getCurrentMonthPeriod(): { from: string; to: string } {
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [year, month] = todayKey.split("-");
  const lastDay = new Date(Date.UTC(Number(year), Number(month), 0))
    .toISOString()
    .slice(0, 10);
  return { from: `${year}-${month}-01`, to: lastDay };
}

export function createInitialHistoryFilters(): HistoryFilterState {
  const { from, to } = getCurrentMonthPeriod();
  return {
    query: "",
    from,
    to,
    status: "ALL",
  };
}

/**
 * Responsive filter toolbar rendered inside approval history TableCards.
 * Combines full-name search, date-range period picker, status select, and reset.
 */
export function ApprovalHistoryToolbar({
  filters,
  onFiltersChange,
  statusOptions,
  searchPlaceholder = "Search full name...",
}: {
  filters: HistoryFilterState;
  onFiltersChange: (next: HistoryFilterState) => void;
  statusOptions: Array<{ value: string; label: string }>;
  searchPlaceholder?: string;
}) {
  const defaultPeriod = useMemo(() => getCurrentMonthPeriod(), []);
  const hasActiveFilters = Boolean(
    filters.query ||
      filters.status !== "ALL" ||
      filters.from !== defaultPeriod.from ||
      filters.to !== defaultPeriod.to,
  );

  return (
    <div className="px-4 sm:px-6 py-3 border-b bg-muted/20 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
      <SearchInput
        className="w-full lg:max-w-xs"
        value={filters.query}
        onChange={(query) => onFiltersChange({ ...filters, query })}
        onClear={() => onFiltersChange({ ...filters, query: "" })}
        placeholder={searchPlaceholder}
      />

      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <RangePicker
          from={filters.from}
          to={filters.to}
          onChange={({ from, to }) => onFiltersChange({ ...filters, from, to })}
          align="end"
        />

        <Select
          value={filters.status}
          onValueChange={(status) => onFiltersChange({ ...filters, status: status ?? "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onFiltersChange(createInitialHistoryFilters())}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
