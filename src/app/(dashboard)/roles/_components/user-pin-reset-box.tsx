"use client";

import { KeyRound, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";

export function UserPinResetBox({
  disabled,
  loading,
  onResetPin,
}: {
  disabled: boolean;
  loading: boolean;
  onResetPin: () => void;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 flex items-center justify-between gap-2 mt-2">
      <div>
        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
          <KeyRound className="size-3.5 text-amber-600 dark:text-amber-400" /> Reset PIN Keamanan QR
        </p>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Reset PIN anggota ini kembali ke PIN default <strong className="font-semibold text-zinc-700 dark:text-zinc-300">000000</strong> jika anggota lupa PIN.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onResetPin}
        disabled={disabled}
        className="text-xs shrink-0 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50"
      >
        {loading ? <LoadingSpinner size={14} /> : <RefreshCw className="size-3.5 mr-1" />}
        Reset PIN (000000)
      </Button>
    </div>
  );
}
