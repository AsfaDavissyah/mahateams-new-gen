import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";

/** Loading skeleton for Role & User directory table and filters. */
export default function RolesLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-9 w-72 rounded-md" />
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>
      <PageSkeleton variant="table" rows={8} />
    </div>
  );
}
