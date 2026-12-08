import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";

/** Loading skeleton for Admin dashboard tabs and operational panels. */
export default function AdminDashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-10 w-64 rounded-lg" />
      <PageSkeleton variant="cards" rows={4} />
      <PageSkeleton variant="table" rows={4} />
    </div>
  );
}
