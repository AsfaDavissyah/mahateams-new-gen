import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { attachUrls } from "@/data/attachments";
import { prisma } from "@/lib/infra/prisma";

const REQUEST_TYPES = ["PERMISSION", "SICK", "DISPENSATION", "LEAVE", "WFH"] as const;

const userSelectFields = {
  name: true,
  email: true,
  role: true,
  defaultStudioId: true,
  defaultStudio: { select: { name: true } },
  placements: {
    where: { status: "ACTIVE" as const },
    select: { studioId: true, studio: { select: { name: true } } },
  },
} satisfies Prisma.UserSelect;

const REQUEST_SELECT = {
  id: true, userId: true, type: true, status: true,
  startDate: true, endDate: true, reason: true,
  reviewerId: true, reviewedAt: true, createdAt: true, updatedAt: true,
  user: { select: userSelectFields },
  reviewer: { select: { name: true } },
} as const;

const CORRECTION_SELECT = {
  id: true, attendanceRecordId: true, requestedById: true, approvedById: true,
  previousStatus: true, newStatus: true, proposedCheckInTime: true, proposedCheckOutTime: true,
  wfhPlan: true, wfhReport: true, reason: true, status: true,
  createdAt: true, updatedAt: true,
  requestedBy: { select: userSelectFields },
  attendanceRecord: { select: { attendanceDate: true } },
  approvedBy: { select: { name: true } },
} as const;

/** Filter scoping user non-SUPER_ADMIN ke studio admin (default + placement aktif). */
export function getDualStudioFilter(
  defaultStudioId: string | null
): Prisma.UserWhereInput {
  const adminStudioId = defaultStudioId ?? "__NO_STUDIO__";
  return {
    role: { not: "SUPER_ADMIN" },
    OR: [
      { defaultStudioId },
      { placements: { some: { studioId: adminStudioId, status: "ACTIVE" as const } } },
    ],
  };
}

export async function getPendingRequests(
  scope: Prisma.RequestWhereInput
) {
  const rows = await prisma.request.findMany({
    where: { status: "PENDING", type: { in: [...REQUEST_TYPES] }, ...scope },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: REQUEST_SELECT,
  });
  return attachUrls("request", rows);
}

export async function getHistoryRequests(
  scope: Prisma.RequestWhereInput
) {
  const rows = await prisma.request.findMany({
    where: {
      status: { in: ["APPROVED", "REJECTED", "CANCELLED"] },
      type: { in: [...REQUEST_TYPES] },
      ...scope,
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: REQUEST_SELECT,
  });
  return attachUrls("request", rows);
}

export async function getPendingCorrections(
  scope: Prisma.AttendanceCorrectionWhereInput
) {
  const rows = await prisma.attendanceCorrection.findMany({
    where: { status: "PENDING", ...scope },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: CORRECTION_SELECT,
  });
  return attachUrls("correction", rows);
}

export async function getHistoryCorrections(
  scope: Prisma.AttendanceCorrectionWhereInput
) {
  const rows = await prisma.attendanceCorrection.findMany({
    where: { status: { in: ["APPROVED", "REJECTED"] }, ...scope },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: CORRECTION_SELECT,
  });
  return attachUrls("correction", rows);
}

/** Attendance record minimal untuk form koreksi (dropdown tanggal + prefill). */
export type CorrectionCandidateRecord = {
  id: string;
  attendanceDate: Date;
  status: string;
  workMode: string;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  wfhPlan: string | null;
  wfhReport: string | null;
};

/** Policy jam kerja studio (check-in/check-out). */
export async function getActiveAttendancePolicy(studioId: string | null) {
  if (!studioId) return null;
  return prisma.attendancePolicy.findFirst({
    where: { studioId, isActive: true },
    orderBy: { createdAt: "desc" },
    select: { checkInTime: true, checkOutTime: true },
  });
}

const CANDIDATE_SELECT = {
  id: true, attendanceDate: true, status: true, workMode: true,
  checkInAt: true, checkOutAt: true, wfhPlan: true, wfhReport: true,
} as const;

/** Record attendance dalam rentang waktu, untuk dropdown koreksi. */
export async function getCorrectableRecords(
  userId: string,
  minDate: Date,
  maxDate: Date
): Promise<CorrectionCandidateRecord[]> {
  return prisma.attendanceRecord.findMany({
    where: {
      userId,
      attendanceDate: { gte: minDate, lte: maxDate },
    },
    orderBy: { attendanceDate: "desc" },
    select: CANDIDATE_SELECT,
  });
}

/** Satu record milik user (fallback preselect koreksi). */
export async function getOwnedAttendanceRecord(
  userId: string,
  recordId: string
): Promise<CorrectionCandidateRecord | null> {
  return prisma.attendanceRecord.findFirst({
    where: { id: recordId, userId },
    select: CANDIDATE_SELECT,
  });
}

/** Riwayat koreksi milik satu user + record terkait (toleran record hilang). */
export async function getMemberCorrectionHistory(userId: string) {
  const rawRows = await prisma.attendanceCorrection.findMany({
    where: { requestedById: userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      attendanceRecordId: true,
      previousStatus: true,
      newStatus: true,
      reason: true,
      status: true,
      approvedBy: { select: { name: true } },
    },
  });
  const correctionRows = await attachUrls("correction", rawRows);

  const correctionRecordIds = [
    ...new Set(correctionRows.map((corr) => corr.attendanceRecordId)),
  ];
  const correctionRecords = correctionRecordIds.length
    ? await prisma.attendanceRecord.findMany({
        where: {
          id: { in: correctionRecordIds },
          userId,
        },
        select: { id: true, attendanceDate: true },
      })
    : [];

  const correctionRecordMap = new Map(
    correctionRecords.map((record) => [record.id, record])
  );

  return correctionRows.map((corr) => ({
    ...corr,
    attendanceRecord: correctionRecordMap.get(corr.attendanceRecordId) ?? null,
  }));
}
