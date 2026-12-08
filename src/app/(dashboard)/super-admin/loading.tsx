import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";

/** Loading skeleton for Super Admin overview (metrics, charts, studio tables). */
export default function SuperAdminLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[88px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
      <PageSkeleton variant="table" rows={5} />
    </div>
  );
}
