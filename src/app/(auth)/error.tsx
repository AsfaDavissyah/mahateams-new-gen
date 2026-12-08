"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";

/** Error boundary for public authentication routes (/login, /reset-password, etc.). */
export default function AuthError({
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
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6">
        <ErrorState
          message="Terjadi kesalahan pada halaman autentikasi. Silakan coba lagi."
          retry={() => unstable_retry()}
        />
        <div className="flex justify-center pb-2">
          <Link href="/login" className="text-xs font-medium text-muted-foreground hover:underline">
            Kembali ke Login
          </Link>
        </div>
      </div>
    </main>
  );
}
