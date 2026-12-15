import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/infra/cache-tags";
import { prisma } from "@/lib/infra/prisma";

/** Pengumuman aktif untuk studio user (cached 5 menit & invalidasi via broadcast). */
export async function getActiveAnnouncements(defaultStudioId: string | null) {
  const scopeKey = defaultStudioId ?? "__none__";
  const rows = await unstable_cache(
    async () =>
      prisma.announcement.findMany({
        where: {
          isActive: true,
          publishAt: { lte: new Date() },
          AND: [
            {
              OR: [{ allStudios: true }, { targetStudioId: scopeKey }],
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
      }),
    ["active-announcements", scopeKey],
    { tags: [CACHE_TAGS.announcements], revalidate: 300 }
  )();

  return rows.map((row) => ({
    ...row,
    publishAt: new Date(row.publishAt),
    eventDate: row.eventDate ? new Date(row.eventDate) : null,
    expiresAt: row.expiresAt ? new Date(row.expiresAt) : null,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  }));
}
