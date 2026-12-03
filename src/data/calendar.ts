import "server-only";

import { prisma } from "@/lib/prisma";

/** Event kalender dalam rentang bulan, scope studio super admin/admin. */
export async function getCalendarEvents({
  startDate,
  endDate,
  isSuperAdmin,
  filterStudioId,
  defaultStudioId,
}: {
  startDate: Date;
  endDate: Date;
  isSuperAdmin: boolean;
  filterStudioId: string;
  defaultStudioId: string | null;
}) {
  return prisma.calendarEvent.findMany({
    where: {
      AND: [
        { startDate: { lte: endDate }, endDate: { gte: startDate } },
        ...(isSuperAdmin
          ? filterStudioId && filterStudioId !== "all"
            ? [
                {
                  OR: [{ studioId: null }, { studioId: filterStudioId }],
                },
              ]
            : []
          : [
              {
                OR: [
                  { studioId: null },
                  { studioId: defaultStudioId ?? "__none__" },
                ],
              },
            ]),
      ],
    },
    include: {
      studio: { select: { name: true } },
    },
    orderBy: { startDate: "asc" },
  });
}
