import { Suspense } from "react";
import { ConfettiTrigger } from "@/components/confetti-trigger";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { requireUser } from "@/lib/auth";
import { SuperAdminContent } from "./_components/super-admin-content";

export const dynamic = "force-dynamic";

export default async function SuperAdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const [currentUser, params] = await Promise.all([requireUser(), searchParams]);
  const currentDate = new Date();
  const birthDate = currentUser.birthDate ? new Date(currentUser.birthDate) : null;
  const isBirthday =
    birthDate &&
    birthDate.getUTCDate() === currentDate.getDate() &&
    birthDate.getUTCMonth() === currentDate.getMonth();

  return (
    <>
      <PageHeader
        badge="Welcome, Super Admin"
        title="Super Admin Dashboard"
        description={`Hello ${currentUser.name}. This page is for Owners to view a summary of Mahative and Kipa in one place.`}
      />
      {isBirthday && (
        <>
          <ConfettiTrigger preset="fireworks" storageKey="user_birthday_confetti" />
          <div className="rounded-xl border border-pink-200 dark:border-pink-900 bg-pink-50 dark:bg-pink-950/20 p-5 text-sm text-pink-850 dark:text-pink-300 mb-6 flex items-center gap-4 shadow-sm">
            <span className="text-3xl">🎂</span>
            <div>
              <h3 className="font-bold text-base text-pink-900 dark:text-pink-400">
                Happy Birthday, {currentUser.name}! 🎉
              </h3>
            </div>
          </div>
        </>
      )}

      <Suspense
        fallback={
          <div className="space-y-6">
            <PageSkeleton variant="cards" rows={4} />
            <PageSkeleton variant="table" rows={5} />
          </div>
        }
      >
        <SuperAdminContent
          monthParam={params.month}
          userId={currentUser.id}
          userRole={currentUser.role}
        />
      </Suspense>
    </>
  );
}
