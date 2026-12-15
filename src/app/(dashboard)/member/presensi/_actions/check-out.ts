"use server";

// Logika checkout presensi WFO (F4 §4 split dari actions.ts).
// `finishCheckout` dipanggil dari check-in.ts saat record belum checkout.

import { redirect } from "next/navigation";
import { getDashboardPath, type AppRole } from "@/lib/auth/auth";
import type { LocationValidationStatus } from "@/generated/prisma/client";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/attendance/checkout-policy";
import { prisma } from "@/lib/infra/prisma";
import { isExtraWorkday } from "@/lib/calendar/workday-balance";
import { revalidatePersonalAttendance } from "./shared";

type Policy = {
  checkInTime: string | null;
  graceMinutes: number | null;
  alphaCutoffTime: string | null;
  checkOutTime: string | null;
} | null;

type ExistingRecord = {
  id: string;
  workMode: string;
  status: string;
  checkInAt: Date | null;
  checkOutAt: Date | null;
};

type Actor = {
  id: string;
  role: AppRole;
  defaultStudioId: string | null;
};

type CheckoutContext = {
  currentUser: Actor;
  existingRecord: ExistingRecord;
  policy: Policy;
  now: Date;
  attendanceDate: Date;
  currentStudioId: string;
  userLat: number;
  userLng: number;
  distance: number;
  locationValidationStatus: LocationValidationStatus;
};

export async function finishCheckout(ctx: CheckoutContext): Promise<never> {
  const { currentUser, existingRecord, policy, now, attendanceDate, currentStudioId, userLat, userLng, distance, locationValidationStatus } = ctx;

  const checkoutEligibility = getCheckoutEligibility({
    checkInAt: existingRecord.checkInAt!,
    now,
    policy,
  });

  if (!checkoutEligibility.isAllowed) {
    redirect(
      `/member/presensi?error=checkout-too-early&time=${formatMinutesAsClock(checkoutEligibility.allowedCheckoutMinutes)}&remaining=${checkoutEligibility.remainingMinutes}`
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const extraWorkday = await isExtraWorkday(attendanceDate, currentStudioId);
    const record = await tx.attendanceRecord.findUnique({
      where: { id: existingRecord.id },
      select: { extraWorkdayBalanceApplied: true },
    });
    const applyExtra = extraWorkday && !record?.extraWorkdayBalanceApplied;

    const updateResult = await tx.attendanceRecord.updateMany({
      where: {
        id: existingRecord.id,
        checkOutAt: null,
      },
      data: {
        checkOutAt: now,
        checkOutLatitude: userLat,
        checkOutLongitude: userLng,
        distanceMeters: distance,
        locationValidationStatus,
        earlyCheckoutMinutes: checkoutEligibility.earlyCheckoutMinutes,
        lateMinutes: 0,
        ...(applyExtra && { extraWorkdayBalanceApplied: true }),
        updatedAt: now,
      },
    });

    if (updateResult.count === 1 && applyExtra) {
      await tx.user.update({
        where: { id: currentUser.id },
        data: {
          workDayBalance: {
            increment: 1,
          },
        },
      });
    }

    return updateResult;
  });

  revalidatePersonalAttendance(currentUser.role, currentUser.id);
  const dashboardPath = `${getDashboardPath(currentUser.role)}/presensi`;
  if (result.count === 1) {
    redirect(`${dashboardPath}?success=checkout`);
  } else {
    redirect(`${dashboardPath}?success=done`);
  }
}
