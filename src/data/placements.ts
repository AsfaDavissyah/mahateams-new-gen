import "server-only";

import { prisma } from "@/lib/infra/prisma";

/** Semua placement + user + studio (manajemen placement super admin). */
export async function getPlacementsAdminData() {
  const [placements, users, studios] = await Promise.all([
    prisma.placement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        studio: { select: { id: true, name: true } },
      },
    }),
    prisma.user.findMany({
      where: {
        accountStatus: "ACTIVE",
        role: { in: ["MEMBER", "ADMIN"] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        defaultStudioId: true,
        defaultStudio: { select: { id: true, name: true } },
        placements: {
          where: { status: "ACTIVE" },
          select: { studioId: true, studio: { select: { name: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.studio.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return { placements, users, studios };
}
