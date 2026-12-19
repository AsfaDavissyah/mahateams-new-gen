import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/auth/auth";
import { ProfileContent } from "./_components/profile-content";
import { ProfileBentoSkeleton } from "./loading";

export default async function ProfilePage() {
  const currentUser = await requireUser();

  return (
    <>
      <PageHeader
        badge="Personal Overview"
        title="My Profile"
        description={`Personal information, attendance statistics, and work calendar for ${currentUser.name}.`}
      />
      <Suspense fallback={<ProfileBentoSkeleton />}>
        <ProfileContent
          user={{
            name: currentUser.name,
            username: currentUser.username,
            email: currentUser.email,
            phoneNumber: currentUser.phoneNumber,
            birthDate: currentUser.birthDate,
            role: currentUser.role,
            memberStatus: currentUser.memberStatus,
            currentMood: currentUser.currentMood,
            defaultStudio: currentUser.defaultStudio,
          }}
          userId={currentUser.id}
          defaultStudioId={currentUser.defaultStudioId}
          showHistoryLink={currentUser.role !== "SUPER_ADMIN"}
        />
      </Suspense>
    </>
  );
}
