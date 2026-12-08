"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { deleteAllPayslipsAction, deletePayslip } from "./actions";
import type { Member, Payslip, Studio } from "./_components/payslip-types";
import { PayslipBulkDialog } from "./_components/payslip-bulk-dialog";
import { PayslipCreateDialog } from "./_components/payslip-create-dialog";
import { PayslipEditDialog } from "./_components/payslip-edit-dialog";
import { PayslipTableTab } from "./_components/payslip-table-tab";

export function PayslipClient({
  initialPayslips,
  members,
  studios,
}: {
  initialPayslips: Payslip[];
  members: Member[];
  studios: Studio[];
}) {
  const [payslips, setPayslips] = useState<Payslip[]>(initialPayslips);
  const [activeStudioId, setActiveStudioId] = useState(studios[0]?.id ?? "");
  const [sortField, setSortField] = useState<string>("name");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [isDeleteAllPending, startDeleteAllTransition] = useTransition();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingPayslip, setEditingPayslip] = useState<Payslip | null>(null);
  const [editRevision, setEditRevision] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const activeStudioName = studios.find((s) => s.id === activeStudioId)?.name ?? "Studio Terpilih";

  const handleDeleteAll = () => {
    if (!confirm(`Apakah Anda yakin ingin menghapus SEMUA slip gaji untuk studio ${activeStudioName}? Tindakan ini tidak dapat dibatalkan!`)) {
      return;
    }

    startDeleteAllTransition(async () => {
      try {
        const res = await deleteAllPayslipsAction(activeStudioId);
        if (res.success) {
          setPayslips(payslips.filter((p) => p.user.defaultStudioId !== activeStudioId));
          toast.success(`All payslips for studio ${activeStudioName} successfully deleted.`);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to delete payslip.");
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this payslip?")) return;
    setDeletingId(id);
    try {
      await deletePayslip(id);
      setPayslips(payslips.filter((p) => p.id !== id));
      toast.success("Payslip successfully deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete payslip.");
    } finally {
      setDeletingId(null);
    }
  };

  const activeStudioPayslipsCount = payslips.filter((p) => p.user.defaultStudioId === activeStudioId).length;

  return (
    <div className="space-y-6 font-sans">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Payslips List</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Manage and send monthly team payslip details.
          </p>
        </div>
      </div>

      <Tabs value={activeStudioId} onValueChange={setActiveStudioId} className="w-full">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <TabsList className="mb-0 flex w-fit flex-wrap">
            {studios.map((studio) => (
              <TabsTrigger key={studio.id} value={studio.id}>
                {studio.name}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="flex items-center gap-2">
            {activeStudioPayslipsCount > 0 && (
              <Button
                variant="destructive"
                onClick={handleDeleteAll}
                disabled={isDeleteAllPending}
                className="flex items-center gap-2"
              >
                {isDeleteAllPending ? <LoadingSpinner size={16} /> : <Trash2 className="size-4" />}
                Delete All
              </Button>
            )}

            <PayslipBulkDialog
              activeStudioId={activeStudioId}
              activeStudioName={activeStudioName}
            />

            <PayslipCreateDialog
              members={members}
              activeStudioId={activeStudioId}
              onCreated={(added) => setPayslips([added, ...payslips])}
            />
          </div>
        </div>

        {studios.map((studio) => (
          <PayslipTableTab
            key={studio.id}
            studio={studio}
            members={members}
            payslips={payslips}
            sortField={sortField}
            sortAsc={sortAsc}
            deletingId={deletingId}
            onSort={handleSort}
            onEdit={(p) => {
              setEditingPayslip(p);
              setEditRevision((r) => r + 1);
              setIsEditOpen(true);
            }}
            onDelete={handleDelete}
          />
        ))}
      </Tabs>

      <PayslipEditDialog
        key={editingPayslip ? `${editingPayslip.id}-${editRevision}` : "empty"}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        payslip={editingPayslip}
        onUpdated={(updated) => setPayslips(payslips.map((p) => (p.id === updated.id ? updated : p)))}
      />
    </div>
  );
}
