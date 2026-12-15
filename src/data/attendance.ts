import "server-only";

import { prisma } from "@/lib/infra/prisma";
import { getActivePlacementStudioId } from "@/data/requests";

/** Record attendance hari ini untuk user (status ringkas di login/QR). */
export async function getTodayAttendanceSummary(
  userId: string,
  todayDate: Date
) {
  return prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: { userId, attendanceDate: todayDate },
    },
    select: {
      checkInAt: true,
      checkOutAt: true,
      status: true,
      lateMinutes: true,
      workMode: true,
    },
  });
}

/** Policy studio aktif untuk cek eligibility check-out. */
export async function getStudioPolicyForCheckout(
  userId: string,
  fallbackStudioId: string | null
) {
  const currentStudioId = await getActivePlacementStudioId(
    userId,
    fallbackStudioId
  );
  if (!currentStudioId) return null;

  return prisma.attendancePolicy.findFirst({
    where: { studioId: currentStudioId, isActive: true },
    orderBy: { createdAt: "desc" },
    select: { checkInTime: true, checkOutTime: true },
  });
}

/** Record attendance hari ini penuh untuk halaman presensi (QR scanner). */
export async function getTodayScannerRecord(
  userId: string,
  todayDate: Date
) {
  return prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: { userId, attendanceDate: todayDate },
    },
    select: {
      id: true,
      checkInAt: true,
      checkOutAt: true,
      status: true,
      workMode: true,
      lateMinutes: true,
    },
  });
}

/** User punya QR credential aktif? */
export async function hasActiveQrCredential(userId: string): Promise<boolean> {
  const cred = await prisma.qrCredential.findFirst({
    where: { userId, status: "ACTIVE" },
    select: { id: true },
  });
  return Boolean(cred);
}

/** QR credential aktif + metadata (dashboard admin). */
export async function getActiveQrCredentialDetail(
  userId: string
): Promise<{ qrUid: string; issuedAt: Date } | null> {
  return prisma.qrCredential.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { issuedAt: "desc" },
    select: { qrUid: true, issuedAt: true },
  });
}

/** Record attendance hari ini fokus mood (halaman Daily Mood). */
export async function getTodayMoodRecord(
  userId: string,
  todayDate: Date
) {
  return prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: { userId, attendanceDate: todayDate },
    },
    select: {
      id: true,
      mood: true,
      moodNote: true,
      checkInAt: true,
      workMode: true,
      wfhPlan: true,
    },
  });
}
