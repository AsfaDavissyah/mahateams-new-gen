"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/shared/filters/search-input";
import { createStudioAction, deleteStudioAction, toggleStudioActiveAction, updateStudioAction } from "./actions";
import { sortAndFilterStudios, type Studio, type StudioPayload } from "./_components/studio-types";
import { StudioTable } from "./_components/studio-table";
import { StudioFormDialog } from "./_components/studio-form-dialog";

export function StudiosClient({ initialStudios }: { initialStudios: Studio[] }) {
  const [studios, setStudios] = useState<Studio[]>(initialStudios);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<{ id: string; kind: "toggle" | "delete" } | null>(null);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [editingStudio, setEditingStudio] = useState<Studio | null>(null);
  const [formError, setFormError] = useState("");
  const [sortField, setSortField] = useState("name");
  const [sortAsc, setSortAsc] = useState(true);

  const handleSort = (field: string) => {
    setSortAsc((prev) => (sortField === field ? !prev : true));
    setSortField(field);
  };

  const sortedAndFilteredStudios = useMemo(
    () => sortAndFilterStudios(studios, searchQuery, sortField, sortAsc),
    [studios, searchQuery, sortField, sortAsc]
  );

  const handleSaveSubmit = (payload: StudioPayload) => {
    setFormError("");
    const currentEditing = editingStudio;
    startTransition(async () => {
      try {
        if (dialogMode === "edit" && currentEditing) {
          const res = await updateStudioAction(currentEditing.id, payload);
          if (res.success) {
            setStudios((prev) => prev.map((s) => (s.id === currentEditing.id ? res.studio : s)));
            setDialogMode(null);
            setEditingStudio(null);
          }
        } else {
          const res = await createStudioAction(payload);
          if (res.success) {
            setStudios((prev) => [res.studio, ...prev]);
            setDialogMode(null);
          }
        }
      } catch (err: unknown) {
        setFormError(err instanceof Error ? err.message : "Failed to save studio.");
      }
    });
  };

  const handleToggleActive = (id: string, nextActive: boolean) => {
    setPendingAction({ id, kind: "toggle" });
    startTransition(async () => {
      try {
        const res = await toggleStudioActiveAction(id, nextActive);
        if (res.success) setStudios((prev) => prev.map((s) => (s.id === id ? res.studio : s)));
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to change studio active status.");
      } finally {
        setPendingAction(null);
      }
    });
  };

  const handleDeleteStudio = (studio: Studio) => {
    if (!confirm(`Permanently delete studio "${studio.name}"? Studios still referenced by other data will be automatically rejected by the system.`)) return;
    setPendingAction({ id: studio.id, kind: "delete" });
    startTransition(async () => {
      try {
        const res = await deleteStudioAction(studio.id);
        if (res.success) setStudios((prev) => prev.filter((s) => s.id !== res.deletedId));
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to delete studio.");
      } finally {
        setPendingAction(null);
      }
    });
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          className="w-full sm:max-w-sm"
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery("")}
          placeholder="Search studio name, slug, or address..."
        />
        <Button
          onClick={() => { setEditingStudio(null); setFormError(""); setDialogMode("add"); }}
          className="w-full sm:w-auto"
        >
          <Plus className="size-4 mr-1.5" />
          Add Branch Studio
        </Button>
      </div>

      <StudioTable
        studios={sortedAndFilteredStudios}
        isPending={isPending}
        pendingAction={pendingAction}
        onSort={handleSort}
        onToggleActive={handleToggleActive}
        onEdit={(s) => { setEditingStudio(s); setFormError(""); setDialogMode("edit"); }}
        onDelete={handleDeleteStudio}
      />

      {dialogMode && (
        <StudioFormDialog
          key={editingStudio?.id ?? "new-studio"}
          open
          mode={dialogMode}
          initialStudio={editingStudio}
          isPending={isPending}
          error={formError}
          onOpenChange={(open) => { if (!open) { setDialogMode(null); setEditingStudio(null); } }}
          onSubmit={handleSaveSubmit}
        />
      )}
    </div>
  );
}
