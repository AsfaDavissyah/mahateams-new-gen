"use client";

import { useEffect } from "react";
import "./globals.css";

/** Root fallback when an unhandled error occurs inside the root layout. */
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full items-center justify-center bg-background px-6 py-16 text-foreground font-sans antialiased">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            An unexpected error occurred. Please return to the dashboard.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
