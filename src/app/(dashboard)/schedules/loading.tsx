import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";

/** Loading skeleton for monthly work schedules toolbar and grid. */
export default function SchedulesLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-9 w-44 rounded-md" />
        <Skeleton className="h-9 w-44 rounded-md" />
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>
      <PageSkeleton variant="table" rows={6} />
    </div>
  );
}
