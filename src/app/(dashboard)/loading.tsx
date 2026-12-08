import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";

/** Default loading skeleton shared across dashboard routes. */
export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <PageSkeleton variant="cards" rows={4} />
      <PageSkeleton variant="table" rows={5} />
    </div>
  );
}
