import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";

/** Loading skeleton for Attendance Report metrics and paginated tables. */
export default function LaporanPresensiLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[76px] sm:h-[88px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-10 w-80 rounded-lg" />
      <PageSkeleton variant="table" rows={6} />
    </div>
  );
}
