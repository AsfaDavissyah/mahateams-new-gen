import { requireUser } from "@/lib/auth";
import { ensureAnnualLeaveForActiveTeams } from "@/lib/annual-leave";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance-time";
import {
  getUsersDirectory,
  getStudiosForScope,
  getMentorCandidates,
} from "@/data/users-directory";
import { RolesClient } from "./roles-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

async function getRoleData(actor: Awaited<ReturnType<typeof requireUser>>) {
  await ensureAnnualLeaveForActiveTeams();

  const isSuperAdmin = actor.role === "SUPER_ADMIN";
  const todayKey = getJakartaDateKey(new Date());
  const todayDate = dateOnlyFromKey(todayKey);

  const scopedWhere = isSuperAdmin
    ? {
        role: {
          not: "SUPER_ADMIN" as const,
        },
      }
    : {
        role: {
          not: "SUPER_ADMIN" as const,
        },
        OR: [
          { defaultStudioId: actor.defaultStudioId ?? "__NO_STUDIO__" },
          { placements: { some: { studioId: actor.defaultStudioId ?? "__NO_STUDIO__", status: "ACTIVE" as const } } }
        ]
      };

  const [users, studios, mentors] = await Promise.all([
    getUsersDirectory(scopedWhere),
    getStudiosForScope(isSuperAdmin, actor.defaultStudioId),
    getMentorCandidates(isSuperAdmin, actor.defaultStudioId),
  ]);

  const mappedUsers = users.map((u) => {
    const todayAtt = u.attendanceRecords.find(
      (r) => r.attendanceDate.getTime() === todayDate.getTime()
    );
    return {
      ...u,
      currentMood: todayAtt?.mood ?? "NEUTRAL",
    };
  });

  return {
    users: mappedUsers,
    studios,
    mentors,
  };
}

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const [currentUser, params] = await Promise.all([
    requireUser(),
    searchParams,
  ]);
  const data = await getRoleData(currentUser);
  const canEditRoles = currentUser.role === "SUPER_ADMIN";

  return (
    <>
      <PageHeader badge={canEditRoles ? "User Management" : "View Only"} title={canEditRoles ? "Users and Roles" : "Studio Users"} description="" />
      <RolesClient
        currentUser={currentUser}
        users={data.users as unknown as Parameters<typeof RolesClient>[0]["users"]}
        studios={data.studios}
        mentors={data.mentors}
        initialSearch={params?.search ?? ""}
      />
    </>
  );
}
