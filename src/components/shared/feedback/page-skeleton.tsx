import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton halaman generik (F5.4). Varians:
 * - "table": header + baris tabel
 * - "cards": grid kartu KPI
 * - "form": field-form bertumpuk
 */
export function PageSkeleton({
  variant = "table",
  rows = 5,
}: {
  variant?: "table" | "cards" | "form";
  rows?: number;
}) {
  if (variant === "cards") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-[88px] rounded-xl" />
        ))}
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div className="grid gap-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="grid gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <Skeleton className="h-10 w-full rounded-lg" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full rounded-lg" />
      ))}
    </div>
  );
}
