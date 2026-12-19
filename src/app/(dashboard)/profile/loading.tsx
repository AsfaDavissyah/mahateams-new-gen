import { Skeleton } from "@/components/ui/skeleton";

export function ProfileBentoSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr] xl:grid-cols-[360px_1fr] items-start">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-[390px] w-full rounded-xl" />
        <Skeleton className="h-[290px] w-full rounded-xl" />
      </div>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-[360px] w-full rounded-xl" />
        <Skeleton className="h-[460px] w-full rounded-xl" />
      </div>
    </div>
  );
}

/** Loading skeleton for /profile while streaming server data. */
export default function ProfileLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <ProfileBentoSkeleton />
    </div>
  );
}
