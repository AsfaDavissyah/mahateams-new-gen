import "server-only";

import { prisma } from "@/lib/prisma";

/** Pengumuman aktif untuk studio user. */
export async function getActiveAnnouncements(defaultStudioId: string | null) {
  return prisma.announcement.findMany({
    where: {
      isActive: true,
      publishAt: { lte: new Date() },
      AND: [
        {
          OR: [{ allStudios: true }, { targetStudioId: defaultStudioId ?? "__none__" }],
        },
        {
          OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
        },
      ],
    },
    orderBy: [
      { priority: "desc" },
      { eventDate: "asc" },
      { createdAt: "desc" },
    ],
  });
}
