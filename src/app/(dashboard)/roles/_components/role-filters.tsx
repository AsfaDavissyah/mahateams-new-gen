"use client";

import { Building2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/shared/filters/search-input";
import { cn } from "@/lib/infra/utils";
import { accountStatusLabel } from "./roles-helpers";

type Props = {
  isSuperAdmin: boolean;
  canShowAdd: boolean;
  defaultStudioId: string | null;
  studios: Array<{ id: string; name: string }>;
  studioFilter: string;
  onStudioChange: (studioId: string) => void;
  memberTypeFilter: "ALL" | "TEAM" | "INTERN";
  onMemberTypeChange: (type: "ALL" | "TEAM" | "INTERN") => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: "ACTIVE" | "INACTIVE" | "ARCHIVED" | "ENDING_SOON";
  onStatusChange: (status: "ACTIVE" | "INACTIVE" | "ARCHIVED" | "ENDING_SOON") => void;
  endingSoonCount: number;
  onAddClick: () => void;
};

export function RoleFilters({
  isSuperAdmin,
  canShowAdd,
  defaultStudioId,
  studios,
  studioFilter,
  onStudioChange,
  memberTypeFilter,
  onMemberTypeChange,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  endingSoonCount,
  onAddClick,
}: Props) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3">
        {isSuperAdmin ? (
          <>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mr-1">
              <Building2 className="size-3.5" aria-hidden="true" />
              Studio
            </div>
            <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-0.5 shadow-sm">
              <Button
                type="button"
                size="sm"
                variant={studioFilter === "ALL" ? "default" : "ghost"}
                className="h-7 px-3 text-xs"
                onClick={() => onStudioChange("ALL")}
              >
                All
              </Button>
              {studios.map((studio) => (
                <Button
                  key={studio.id}
                  type="button"
                  size="sm"
                  variant={studioFilter === studio.id ? "default" : "ghost"}
                  className="h-7 px-3 text-xs"
                  onClick={() => onStudioChange(studio.id)}
                >
                  {studio.name}
                </Button>
              ))}
            </div>
            <div className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 mr-2 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-md">
              <Building2 className="size-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              Studio: {studios.find((s) => s.id === defaultStudioId)?.name ?? "My Studio"}
            </div>
            <div className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />
          </>
        )}

        <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-0.5 shadow-sm">
          {(["ALL", "TEAM", "INTERN"] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={memberTypeFilter === type ? "default" : "ghost"}
              className="h-7 px-3 text-xs"
              onClick={() => onMemberTypeChange(type)}
            >
              {type === "ALL" ? "All" : type === "TEAM" ? "Team" : "Intern"}
            </Button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {canShowAdd && (
            <Button size="sm" onClick={onAddClick}>
              <UserPlus aria-hidden="true" className="size-3.5" />
              Add Member
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          className="w-full sm:max-w-sm"
          value={searchQuery}
          onChange={onSearchChange}
          onClear={() => onSearchChange("")}
          placeholder="Search full name..."
        />
        <div className="flex gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5 shadow-sm flex-wrap">
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "ACTIVE" ? "default" : "ghost"}
            className="h-7 px-3 text-xs"
            onClick={() => onStatusChange("ACTIVE")}
          >
            Active
          </Button>
          <Button
            type="button"
            size="sm"
            variant={statusFilter === "ENDING_SOON" ? "default" : "ghost"}
            className={cn(
              "h-7 px-2.5 text-xs flex items-center gap-1.5",
              statusFilter === "ENDING_SOON" ? "" : endingSoonCount > 0 ? "text-indigo-700 dark:text-indigo-300 font-semibold" : ""
            )}
            onClick={() => onStatusChange("ENDING_SOON")}
          >
            <span>Ending Soon</span>
            {endingSoonCount > 0 && (
              <span className={cn(
                "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
                statusFilter === "ENDING_SOON" ? "bg-white/20 text-white" : "bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200"
              )}>
                {endingSoonCount}
              </span>
            )}
          </Button>
          {(["INACTIVE", "ARCHIVED"] as const).map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFilter === status ? "default" : "ghost"}
              className="h-7 px-3 text-xs"
              onClick={() => onStatusChange(status)}
            >
              {accountStatusLabel[status]}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
