"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/shared/filters/search-input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { updatePlacementStatusAction } from "./actions";
import {
  PLACEMENT_STATUS_LABEL,
  normalizePlacement,
  type ExtendedUser,
  type Placement,
  type StudioOption,
} from "./_components/placement-types";
import { PlacementsTableCard } from "./_components/placements-table-card";
import { PlacementFormDialog } from "./_components/placement-form-dialog";

type Props = {
  initialPlacements: Placement[];
  users: ExtendedUser[];
  studios: StudioOption[];
};

export function PlacementsClient({ initialPlacements, users, studios }: Props) {
  const [placements, setPlacements] = useState<Placement[]>(initialPlacements);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusTab, setStatusTab] = useState<"ALL" | "ACTIVE" | "COMPLETED" | "CANCELLED">("ALL");
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<{ id: string; status: "COMPLETED" | "CANCELLED" } | null>(null);
  const [sortField, setSortField] = useState<string>("userName");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editingPlacement, setEditingPlacement] = useState<Placement | null>(null);
  const [editRevision, setEditRevision] = useState(0);
  const [editOpen, setEditOpen] = useState(false);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortedAndFilteredPlacements = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let result = statusTab === "ALL" ? placements : placements.filter((p) => p.status === statusTab);
    if (q) {
      result = result.filter((p) => p.user.name.toLowerCase().includes(q) || p.studio.name.toLowerCase().includes(q));
    }

    return [...result].sort((a, b) => {
      let aVal: string | number = "";
      let bVal: string | number = "";

      if (sortField === "userName") {
        aVal = a.user.name.toLowerCase();
        bVal = b.user.name.toLowerCase();
      } else if (sortField === "studio") {
        aVal = a.studio.name.toLowerCase();
        bVal = b.studio.name.toLowerCase();
      } else if (sortField === "startDate") {
        aVal = new Date(a.startDate).getTime();
        bVal = new Date(b.startDate).getTime();
      } else if (sortField === "endDate") {
        aVal = a.endDate ? new Date(a.endDate).getTime() : Infinity;
        bVal = b.endDate ? new Date(b.endDate).getTime() : Infinity;
      } else if (sortField === "status") {
        aVal = a.status;
        bVal = b.status;
      }

      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [searchQuery, statusTab, placements, sortField, sortAsc]);

  const handleUpdateStatus = (id: string, status: "COMPLETED" | "CANCELLED") => {
    if (!confirm(`Are you sure you want to mark this placement as ${PLACEMENT_STATUS_LABEL[status]}?`)) {
      return;
    }

    setPendingAction({ id, status });
    startTransition(async () => {
      try {
        const res = await updatePlacementStatusAction(id, status);
        if (res.success && res.placement) {
          const updated = normalizePlacement(res.placement);
          setPlacements(placements.map((p) => (p.id === id ? updated : p)));
        } else {
          alert(res.error || "Failed to update placement status.");
        }
      } finally {
        setPendingAction(null);
      }
    });
  };

  return (
    <div className="grid gap-6 min-w-0 w-full max-w-full">
      <Tabs value={statusTab} onValueChange={(val) => setStatusTab(val as typeof statusTab)} className="w-full min-w-0 max-w-full space-y-3">
        <div className="flex flex-col gap-3 min-w-0 w-full">
          <div className="w-full overflow-x-auto pb-1 sm:pb-0">
            <TabsList className="bg-zinc-100 dark:bg-zinc-800/80 p-1 h-9 justify-start max-w-full inline-flex">
              <TabsTrigger value="ALL" className="text-xs px-3 font-semibold cursor-pointer">All Statuses</TabsTrigger>
              <TabsTrigger value="ACTIVE" className="text-xs px-3 font-semibold cursor-pointer">Active</TabsTrigger>
              <TabsTrigger value="COMPLETED" className="text-xs px-3 font-semibold cursor-pointer">Completed</TabsTrigger>
              <TabsTrigger value="CANCELLED" className="text-xs px-3 font-semibold cursor-pointer">Cancelled</TabsTrigger>
            </TabsList>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 min-w-0 w-full">
            <SearchInput
              className="flex-1 max-w-full sm:max-w-xs"
              value={searchQuery}
              onChange={setSearchQuery}
              onClear={() => setSearchQuery("")}
              placeholder="Search member or studio..."
            />
            <Button onClick={() => setAddOpen(true)} size="sm" className="h-9 text-xs shrink-0 cursor-pointer">
              <Plus className="size-4 mr-1.5" />
              Add Placement
            </Button>
          </div>
        </div>
      </Tabs>

      <PlacementsTableCard
        placements={sortedAndFilteredPlacements}
        isPending={isPending}
        pendingAction={pendingAction}
        onSort={handleSort}
        onEdit={(p) => {
          setEditingPlacement(p);
          setEditRevision((r) => r + 1);
          setEditOpen(true);
        }}
        onUpdateStatus={handleUpdateStatus}
      />

      <PlacementFormDialog
        mode="add"
        open={addOpen}
        onOpenChange={setAddOpen}
        users={users}
        studios={studios}
        onSaved={(_, pl) => setPlacements([pl, ...placements])}
      />

      <PlacementFormDialog
        key={editingPlacement ? `${editingPlacement.id}-${editRevision}` : "empty-edit"}
        mode="edit"
        open={editOpen}
        onOpenChange={setEditOpen}
        users={users}
        studios={studios}
        editingPlacement={editingPlacement}
        onSaved={(_, pl) => setPlacements(placements.map((item) => (item.id === pl.id ? pl : item)))}
      />
    </div>
  );
}
