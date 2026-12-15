import "server-only";

import { prisma } from "@/lib/infra/prisma";

/** Audit logs terfilter + entity list + actors untuk filter dropdown. */
export async function getAuditLogsData({
  actorId,
  entity,
  search,
}: {
  actorId: string;
  entity: string;
  search: string;
}) {
  const [logs, uniqueEntitiesGroup, actors] = await Promise.all([
    prisma.auditLog.findMany({
      where: {
        ...(actorId ? { actorId } : {}),
        ...(entity ? { entity } : {}),
        ...(search
          ? {
              OR: [
                { action: { contains: search, mode: "insensitive" } },
                { entity: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        actor: { select: { name: true, email: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.auditLog.groupBy({ by: ["entity"] }),
    prisma.user.findMany({
      where: {
        role: { in: ["SUPER_ADMIN", "ADMIN"] },
        accountStatus: "ACTIVE",
      },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    logs,
    entities: uniqueEntitiesGroup.map((g) => g.entity),
    actors,
  };
}
