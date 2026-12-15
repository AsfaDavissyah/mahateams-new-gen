import "server-only";

import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { prisma } from "@/lib/infra/prisma";

export const MISSED_CHECKOUT_NOTIFICATION_TITLE = "Missed Check-out";

/** Finds the latest past-day work record where the user checked in, did not check out, and has no PENDING/APPROVED correction. */
export async function findUnresolvedMissedCheckoutRecord(
  userId: string,
  beforeDate: Date,
) {
  return prisma.attendanceRecord.findFirst({
    where: {
      userId,
      checkInAt: { not: null },
      checkOutAt: null,
      attendanceDate: { lt: beforeDate },
      status: { in: ["PRESENT", "ON_TIME", "LATE", "WFH"] },
      corrections: {
        none: {
          status: { in: ["PENDING", "APPROVED"] },
        },
      },
    },
    orderBy: { attendanceDate: "desc" },
    select: {
      id: true,
      attendanceDate: true,
      status: true,
      workMode: true,
      checkInAt: true,
      wfhPlan: true,
      wfhReport: true,
      ownerStudioId: true,
      locationStudioId: true,
    },
  });
}

export const findLatestMissedCheckoutRecord = findUnresolvedMissedCheckoutRecord;

/**
 * Sends a single non-blocking "Missed Check-out" notification per user for today's
 * unclosed check-ins without filling `checkOutAt` or mutating `workDayBalance`.
 */
export async function notifyMissedCheckoutRecords(todayKey = getJakartaDateKey()) {
  const todayDate = dateOnlyFromKey(todayKey);
  const startOfDayUtc = new Date(`${todayKey}T00:00:00.000Z`);
  const endOfDayUtc = new Date(startOfDayUtc.getTime() + 24 * 60 * 60 * 1000);

  const activeRecords = await prisma.attendanceRecord.findMany({
    where: {
      attendanceDate: todayDate,
      checkInAt: { not: null },
      checkOutAt: null,
      status: { in: ["PRESENT", "ON_TIME", "LATE", "WFH"] },
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (activeRecords.length === 0) return 0;

  const existingNotifs = await prisma.notification.findMany({
    where: {
      userId: { in: activeRecords.map((r) => r.userId) },
      title: MISSED_CHECKOUT_NOTIFICATION_TITLE,
      createdAt: { gte: startOfDayUtc, lt: endOfDayUtc },
    },
    select: { userId: true },
  });
  const alreadyNotified = new Set(existingNotifs.map((n) => n.userId));

  let notifiedCount = 0;
  for (const record of activeRecords) {
    if (alreadyNotified.has(record.userId)) continue;

    await prisma.notification.create({
      data: {
        userId: record.userId,
        title: MISSED_CHECKOUT_NOTIFICATION_TITLE,
        message:
          "You did not check out today. Your attendance has been flagged as Missed Check-out (Did not check out). Submit a correction if you need to add your check-out time.",
      },
    });
    alreadyNotified.add(record.userId);
    notifiedCount++;
  }

  return notifiedCount;
}
