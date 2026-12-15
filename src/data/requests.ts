import "server-only";

import { prisma } from "@/lib/infra/prisma";
import { attachUrls } from "@/data/attachments";

export type MemberRequestItem = {
  id: string;
  type: string;
  status: string;
  startDate: Date;
  endDate: Date;
  reason: string;
  attachmentUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  reviewer: { name: string } | null;
};

export type StudioCalendarDates = {
  offDaysOfWeek: number[];
  holidayDates: string[];
  replacementDates: string[];
};

/** Saldo cuti tahunan user. */
export async function getAnnualLeaveBalance(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { annualLeaveBalance: true },
  });
  return user?.annualLeaveBalance ?? 12;
}

/** Semua request milik satu user (history, maks 100, tanpa menarik blob base64). */
export async function getMemberRequests(
  userId: string
): Promise<MemberRequestItem[]> {
  const rows = await prisma.request.findMany({
    where: {
      userId,
      type: { in: ["PERMISSION", "SICK", "DISPENSATION", "LEAVE", "WFH"] },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      type: true,
      status: true,
      startDate: true,
      endDate: true,
      reason: true,
      createdAt: true,
      updatedAt: true,
      reviewer: { select: { name: true } },
    },
  });

  return attachUrls("request", rows);
}

/** Studio aktif dari placement, fallback ke defaultStudioId caller. */
export async function getActivePlacementStudioId(
  userId: string,
  fallbackStudioId: string | null
): Promise<string | null> {
  const placement = await prisma.placement.findFirst({
    where: { userId, status: "ACTIVE" },
    select: { studioId: true },
  });
  return placement?.studioId || fallbackStudioId;
}

/** Off-days mingguan + kalender (holiday/replacement) untuk satu studio. */
export async function getStudioCalendarDates(
  studioId: string | null
): Promise<StudioCalendarDates> {
  let offDaysOfWeek = [0, 1]; // Default fallback: Sunday (0) and Monday (1)

  if (studioId) {
    const weeklyRules = await prisma.weeklyWorkRule.findMany({
      where: { studioId },
      select: { dayOfWeek: true, isWorkday: true, isOptional: true },
    });
    if (weeklyRules.length > 0) {
      offDaysOfWeek = weeklyRules
        .filter((r) => !r.isWorkday || r.isOptional)
        .map((r) => (r.dayOfWeek === 7 ? 0 : r.dayOfWeek));
    }
  }

  const calendarEvents = await prisma.calendarEvent.findMany({
    where: {
      OR: [
        { studioId: null },
        ...(studioId ? [{ studioId }] : []),
      ],
      type: {
        in: [
          "NATIONAL_HOLIDAY",
          "COMPANY_LEAVE",
          "REGULAR_OFF_DAY",
          "REPLACEMENT_WORKDAY",
        ],
      },
    },
    select: { startDate: true, endDate: true, type: true },
  });

  const holidayDates: string[] = [];
  const replacementDates: string[] = [];

  for (const evt of calendarEvents) {
    const cur = new Date(evt.startDate);
    const endE = new Date(evt.endDate);
    while (cur <= endE) {
      const year = cur.getUTCFullYear();
      const month = String(cur.getUTCMonth() + 1).padStart(2, "0");
      const day = String(cur.getUTCDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      if (evt.type === "REPLACEMENT_WORKDAY") {
        replacementDates.push(dateStr);
      } else {
        holidayDates.push(dateStr);
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  }

  return { offDaysOfWeek, holidayDates, replacementDates };
}
