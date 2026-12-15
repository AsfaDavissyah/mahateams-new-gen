// Finalisasi WIP `claimAlphaAsWfhCheckIn` (keputusan terkunci #3, ADR-006):
// check-in WFH di atas record ALPHA harus refund saldo alpha yang sudah dipotong.
// Dipisah dari action biar bisa di-unit-test tanpa DB (lihat F10 §2).

import type { Prisma } from "@/generated/prisma/client";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";

type ClaimResult = "created" | "claimed" | "unchanged";

type ClaimParams = {
  userId: string;
  /** Wajib — AttendanceRecord.ownerStudioId non-nullable di schema. */
  ownerStudioId: string;
  locationStudioId: string | null | undefined;
  wfhPlan: string;
  now?: Date;
};

/**
 * Check-in WFH dengan refund saldo alpha.
 *
 * Perilaku final (docs/refactor/f03-data-access-layer.md):
 * 1. record ALPHA ada     → update: status=WFH, checkInAt, wfhPlan, absenceBalanceApplied=false
 * 2. absenceBalanceApplied sebelumnya true → workDayBalance += 1 (refund)
 * 3. tidak ada record     → create baru status WFH
 * 4. record sudah check-in → no-op (idempotent, cegah dobel refund)
 *
 * Baca ulang record DI DALAM tx — snapshot dari luar transaction bisa basi.
 */
export async function claimAlphaAsWfhCheckIn(
  tx: Prisma.TransactionClient,
  params: ClaimParams
): Promise<ClaimResult> {
  const { userId, wfhPlan } = params;
  const now = params.now ?? new Date();
  const attendanceDate = dateOnlyFromKey(getJakartaDateKey(now));
  const ownerStudioId = params.ownerStudioId;
  const locationStudioId = params.locationStudioId;

  const record = await tx.attendanceRecord.findUnique({
    where: { userId_attendanceDate: { userId, attendanceDate } },
    select: {
      id: true,
      status: true,
      checkInAt: true,
      absenceBalanceApplied: true,
    },
  });

  if (!record) {
    await tx.attendanceRecord.create({
      data: {
        userId,
        attendanceDate,
        ownerStudioId,
        locationStudioId: locationStudioId ?? undefined,
        workMode: "WFH",
        status: "WFH",
        checkInAt: now,
        wfhPlan,
        locationValidationStatus: "NOT_REQUIRED",
        createdById: userId,
      },
    });
    return "created";
  }

  // Sudah check-in (mode apa pun) → idempotent, jangan sentuh lagi.
  if (record.checkInAt) return "unchanged";

  const refund = record.absenceBalanceApplied === true;

  await tx.attendanceRecord.update({
    where: { id: record.id },
    data: {
      workMode: "WFH",
      status: "WFH",
      checkInAt: now,
      wfhPlan,
      locationValidationStatus: "NOT_REQUIRED",
      absenceBalanceApplied: false,
      updatedAt: now,
    },
  });

  if (refund) {
    await tx.user.update({
      where: { id: userId },
      data: { workDayBalance: { increment: 1 } },
    });
  }

  return "claimed";
}
