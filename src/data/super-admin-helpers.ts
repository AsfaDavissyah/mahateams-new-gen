import "server-only";

import { prisma } from "@/lib/infra/prisma";

type StudioLite = {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  radiusMeters: number;
};

/** Statistik per studio untuk tabel summary super admin. */
export async function getStudioRowsWithStats(
  studios: StudioLite[],
  monthStart: Date,
  monthEnd: Date
) {
  return Promise.all(
    studios.map(async (studio) => {
    const [
      studioAdmins,
      studioMembers,
      activePlacements,
      attendanceThisMonth,
      outsideRadius,
    ] = await Promise.all([
      prisma.user.count({
        where: {
          defaultStudioId: studio.id,
          accountStatus: "ACTIVE",
          role: "ADMIN",
        },
      }),
      prisma.user.count({
        where: {
          defaultStudioId: studio.id,
          accountStatus: "ACTIVE",
          role: "MEMBER",
        },
      }),
      prisma.placement.count({
        where: {
          studioId: studio.id,
          status: "ACTIVE",
        },
      }),
      prisma.attendanceRecord.count({
        where: {
          ownerStudioId: studio.id,
          attendanceDate: { gte: monthStart, lt: monthEnd },
        },
      }),
      prisma.attendanceRecord.count({
        where: {
          locationStudioId: studio.id,
          attendanceDate: { gte: monthStart, lt: monthEnd },
          locationValidationStatus: "OUTSIDE_RADIUS",
        },
      }),
    ]);

    return {
      ...studio,
      studioAdmins,
      studioMembers,
      activePlacements,
      attendanceThisMonth,
      outsideRadius,
    };
    })
  );
}
