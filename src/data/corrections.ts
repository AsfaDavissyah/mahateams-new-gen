import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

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
  id: true,
  userId: true,
  type: true,
  status: true,
  startDate: true,
  endDate: true,
  reason: true,
  attachmentUrl: true,
  reviewerId: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  user: { select: userSelectFields },
  reviewer: { select: { name: true } },
} as const;

const CORRECTION_INCLUDE = {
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
  return prisma.request.findMany({
    where: { status: "PENDING", type: { in: [...REQUEST_TYPES] }, ...scope },
    orderBy: { createdAt: "desc" },
    select: REQUEST_SELECT,
  });
}

export async function getHistoryRequests(
  scope: Prisma.RequestWhereInput
) {
  return prisma.request.findMany({
    where: {
      status: { in: ["APPROVED", "REJECTED", "CANCELLED"] },
      type: { in: [...REQUEST_TYPES] },
      ...scope,
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: REQUEST_SELECT,
  });
}

export async function getPendingCorrections(
  scope: Prisma.AttendanceCorrectionWhereInput
) {
  return prisma.attendanceCorrection.findMany({
    where: { status: "PENDING", ...scope },
    orderBy: { createdAt: "desc" },
    include: CORRECTION_INCLUDE,
  });
}

export async function getHistoryCorrections(
  scope: Prisma.AttendanceCorrectionWhereInput
) {
  return prisma.attendanceCorrection.findMany({
    where: { status: { in: ["APPROVED", "REJECTED"] }, ...scope },
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: CORRECTION_INCLUDE,
  });
}
