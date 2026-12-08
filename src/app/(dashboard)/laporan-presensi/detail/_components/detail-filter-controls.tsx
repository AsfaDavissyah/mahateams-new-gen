"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RangePicker } from "@/components/shared/filters/range-picker";
import type { MetricType } from "../page";

type Props = {
  metric: MetricType;
  rangeFrom: string;
  rangeTo: string;
  selectedStudio: string;
  defaultStudioName: string | null;
  isSuperAdmin: boolean;
  studios: Array<{ id: string; name: string }>;
  memberStatus: "ALL" | "TEAM" | "INTERN";
  searchQuery: string;
  inputSearch: string;
  onInputSearchChange: (value: string) => void;
  onUpdateParams: (params: Partial<{
    metric: MetricType;
    from: string;
    to: string;
    studio: string;
    memberStatus: string;
    q: string;
  }>) => void;
  onReset: (defaultFrom: string, defaultTo: string) => void;
};

function getDefaultMonthRange() {
  const now = new Date();
  const defaultFrom = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
  const defaultTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0))
    .toISOString()
    .slice(0, 10);
  return { defaultFrom, defaultTo };
}

/** Filter controls bar inside the attendance detail card header. */
export function DetailFilterControls({
  metric,
  rangeFrom,
  rangeTo,
  selectedStudio,
  defaultStudioName,
  isSuperAdmin,
  studios,
  memberStatus,
  searchQuery,
  inputSearch,
  onInputSearchChange,
  onUpdateParams,
  onReset,
}: Props) {
  const { defaultFrom, defaultTo } = getDefaultMonthRange();
  const hasActiveFilters =
    searchQuery ||
    memberStatus !== "ALL" ||
    (isSuperAdmin && selectedStudio !== "all") ||
    rangeFrom !== defaultFrom ||
    rangeTo !== defaultTo;

  return (
    <div className="flex flex-wrap items-end gap-3 flex-1 justify-end">
      {metric !== "MINUS_WORKDAYS" && (
        <div className="grid gap-1.5">
          <label htmlFor="filter-range-from" className="text-xs font-medium text-muted-foreground">
            Periode
          </label>
          <RangePicker
            from={rangeFrom}
            to={rangeTo}
            onChange={({ from, to }) => {
              if (!from || !to) return;
              onUpdateParams({ from, to });
            }}
          />
        </div>
      )}

      <div className="grid gap-1.5">
        <label htmlFor="filter-studio" className="text-xs font-medium text-muted-foreground">
          Studio Scope
        </label>
        <select
          id="filter-studio"
          value={selectedStudio}
          disabled={!isSuperAdmin}
          onChange={(e) => onUpdateParams({ studio: e.target.value })}
          className="h-9 rounded-md border border-input bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-75"
        >
          {isSuperAdmin && <option value="all">All Studios (Mahative & Kipa)</option>}
          {studios.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          {!isSuperAdmin && !studios.some((s) => s.id === selectedStudio) && (
            <option value={selectedStudio}>{defaultStudioName || "My Studio"}</option>
          )}
        </select>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="filter-member-status" className="text-xs font-medium text-muted-foreground">
          Member Type
        </label>
        <select
          id="filter-member-status"
          value={memberStatus}
          onChange={(e) =>
            onUpdateParams({
              memberStatus: e.target.value as "ALL" | "TEAM" | "INTERN",
            })
          }
          className="h-9 rounded-md border border-input bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="ALL">All Types (Team & Intern)</option>
          <option value="TEAM">Team Only</option>
          <option value="INTERN">Intern Only</option>
        </select>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="filter-search" className="text-xs font-medium text-muted-foreground">
          Search Name / Email
        </label>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <input
            id="filter-search"
            type="text"
            placeholder="Search member..."
            value={inputSearch}
            onChange={(e) => onInputSearchChange(e.target.value)}
            className="h-9 rounded-md border border-input bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 pl-8 pr-8 text-sm focus:outline-none focus:ring-1 focus:ring-ring w-48 sm:w-64"
          />
          {inputSearch && (
            <button
              type="button"
              onClick={() => {
                onInputSearchChange("");
                onUpdateParams({ q: "" });
              }}
              className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              title="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onReset(defaultFrom, defaultTo)}
          className="h-9 text-xs text-muted-foreground"
        >
          Reset Filter
        </Button>
      )}
    </div>
  );
}
