"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";

/** Error boundary inside the dashboard shell preserving sidebar navigation. */
export default function DashboardError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 text-center">
      <ErrorState message="Failed to load this page. Please check your connection or try again later." />
      <div className="flex justify-center pb-4">
        <Link
          href="/"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
