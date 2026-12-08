"use client";

import { useEffect } from "react";
import "./globals.css";

/** Root fallback when an unhandled error occurs inside the root layout. */
export default function GlobalError({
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
    <html lang="en" className="h-full">
      <body className="flex min-h-full items-center justify-center bg-background px-6 py-16 text-foreground font-sans antialiased">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">Terjadi kesalahan sistem</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Aplikasi mengalami gangguan tak terduga. Silakan coba muat ulang.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => unstable_retry()}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Coba lagi
            </button>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              Ke Beranda
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
