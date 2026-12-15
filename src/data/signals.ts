import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/infra/prisma";
import { getActivePlacementStudioId } from "@/data/requests";

/** Members + attendance hari ini untuk halaman Team Mood. */
export async function getTeamMoodMembers(
  actorRole: string,
  targetStudioId: string | null,
  todayDate: Date
) {
  const whereClause: Prisma.UserWhereInput = {
    accountStatus: "ACTIVE",
    role: { notIn: ["SUPER_ADMIN"] },
  };

  if (actorRole !== "SUPER_ADMIN" && targetStudioId) {
    whereClause.OR = [
      { placements: { some: { studioId: targetStudioId, status: "ACTIVE" } } },
      {
        defaultStudioId: targetStudioId,
        placements: { none: { status: "ACTIVE" } },
      },
    ];
  }

  return prisma.user.findMany({
    where: whereClause,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      defaultStudio: {
        select: { name: true },
      },
      placements: {
        where: { status: "ACTIVE" },
        select: {
          studio: { select: { name: true } },
        },
      },
      attendanceRecords: {
        where: { attendanceDate: todayDate },
        select: {
          mood: true,
          moodNote: true,
          workMode: true,
          status: true,
          checkInAt: true,
        },
      },
    },
  });
}

export { getActivePlacementStudioId };
