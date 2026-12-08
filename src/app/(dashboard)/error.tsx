"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";

/** Error boundary inside the dashboard shell preserving sidebar navigation. */
export default function DashboardError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <ErrorState
        message="Gagal memuat data halaman ini. Kemungkinan koneksi database sedang bermasalah."
        retry={() => unstable_retry()}
      />
      <div className="flex justify-center pb-4">
        <Link href="/" className="text-xs font-medium text-muted-foreground hover:underline">
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
