"use server";

// Action presensi WFO: check-in via QR + geolocation, check-out. (F4 §4 split)

import { redirect } from "next/navigation";
import { getDashboardPath, requireAnyRole, verifyPassword } from "@/lib/auth";
import {
  dateOnlyFromKey,
  getDayOfWeek,
  getJakartaDateKey,
  getJakartaMinutes,
  timeToMinutes,
} from "@/lib/attendance-time";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/checkout-policy";
import { prisma } from "@/lib/prisma";
import { isExtraWorkday } from "@/lib/workday-balance";
import { calculateDistance, isUniqueConstraintError, revalidatePersonalAttendance } from "./_shared";

export async function submitWfoAttendanceAction(formData: FormData) {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);
  const qrUid = String(formData.get("qrUid") ?? "").trim();

  if (!qrUid) {
    redirect("/member/presensi?error=qr");
  }

  // Check active placement
  const activePlacement = await prisma.placement.findFirst({
    where: {
      userId: currentUser.id,
      status: "ACTIVE",
    },
    select: {
      studioId: true,
    },
  });
  const currentStudioId = activePlacement?.studioId ?? currentUser.defaultStudioId;

  if (!currentStudioId) {
    redirect("/member/presensi?error=studio");
  }

  const latStr = String(formData.get("latitude") ?? "").trim();
  const lngStr = String(formData.get("longitude") ?? "").trim();

  if (!latStr || !lngStr) {
    redirect("/member/presensi?error=location-required");
  }

  const userLat = parseFloat(latStr);
  const userLng = parseFloat(lngStr);
  if (isNaN(userLat) || isNaN(userLng)) {
    redirect("/member/presensi?error=location-required");
  }

  const credential = await prisma.qrCredential.findUnique({
    where: {
      qrUid,
    },
    select: {
      id: true,
      userId: true,
      tokenHash: true,
      status: true,
    },
  });

  if (
    !credential ||
    credential.userId !== currentUser.id ||
    credential.status !== "ACTIVE" ||
    !verifyPassword(qrUid, credential.tokenHash)
  ) {
    redirect("/member/presensi?error=qr");
  }

  const now = new Date();
  const todayKey = getJakartaDateKey(now);
  const attendanceDate = dateOnlyFromKey(todayKey);
  const dayOfWeek = getDayOfWeek(todayKey);

  const [policy, personalSchedule, weeklyRule, holiday, replacementWorkday, existingRecord, studio] =
    await Promise.all([
      prisma.attendancePolicy.findFirst({
        where: {
          studioId: currentStudioId,
          isActive: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          checkInTime: true,
          graceMinutes: true,
          alphaCutoffTime: true,
          checkOutTime: true,
        },
      }),
      prisma.personalWorkSchedule.findUnique({
        where: {
          userId_workDate: {
            userId: currentUser.id,
            workDate: attendanceDate,
          },
        },
        select: {
          workMode: true,
        },
      }),
      prisma.weeklyWorkRule.findUnique({
        where: {
          studioId_dayOfWeek: {
            studioId: currentStudioId,
            dayOfWeek,
          },
        },
        select: { isWorkday: true, isOptional: true },
      }),
      prisma.calendarEvent.findFirst({
        where: {
          OR: [{ studioId: null }, { studioId: currentStudioId }],
          type: { in: ["NATIONAL_HOLIDAY", "COMPANY_LEAVE", "REGULAR_OFF_DAY", "STUDIO_EVENT"] },
          startDate: { lte: attendanceDate },
          endDate: { gte: attendanceDate },
        },
        select: { id: true, type: true },
      }),
      prisma.calendarEvent.findFirst({
        where: {
          studioId: currentStudioId,
          type: "REPLACEMENT_WORKDAY",
          startDate: { lte: attendanceDate },
          endDate: { gte: attendanceDate },
        },
        select: { id: true },
      }),
      prisma.attendanceRecord.findUnique({
        where: {
          userId_attendanceDate: {
            userId: currentUser.id,
            attendanceDate,
          },
        },
        select: {
          id: true,
          workMode: true,
          status: true,
          checkInAt: true,
          checkOutAt: true,
        },
      }),
      prisma.studio.findUnique({
        where: { id: currentStudioId },
        select: { latitude: true, longitude: true, radiusMeters: true },
      }),
    ]);

  if (!studio || studio.latitude === null || studio.longitude === null) {
    redirect("/member/presensi?error=studio-location-missing");
  }

  const distance = calculateDistance(userLat, userLng, studio.latitude, studio.longitude);
  const maxRadius = studio.radiusMeters ?? 100;

  if (distance > maxRadius) {
    redirect("/member/presensi?error=outside-radius");
  }

  const locationValidationStatus = "INSIDE_RADIUS";

  const isHardHoliday = holiday?.type === "NATIONAL_HOLIDAY" || holiday?.type === "COMPANY_LEAVE";
  const isOptionalWorkday = (weeklyRule?.isOptional || (dayOfWeek === 1 && !weeklyRule)) && !isHardHoliday && personalSchedule?.workMode !== "WFH";
  const isWeekendOrHoliday =
    ((holiday && !replacementWorkday) ||
      (weeklyRule?.isWorkday === false && personalSchedule?.workMode !== "WFO" && !replacementWorkday)) &&
    !isOptionalWorkday;

  // WFO override WFH: Block WFO scan if scheduled for WFH or already checked in WFH
  if (personalSchedule?.workMode === "WFH" || (existingRecord?.workMode === "WFH" && existingRecord.checkInAt)) {
    redirect("/member/presensi?error=mode");
  }

  if (isWeekendOrHoliday) {
    redirect("/member/presensi?error=mode");
  }

  if (existingRecord?.workMode && existingRecord.workMode !== "WFO") {
    redirect("/member/presensi?error=mode");
  }

  if (existingRecord?.status === "ALPHA") {
    redirect("/member/presensi?error=alpha");
  }

  if (existingRecord?.checkInAt && existingRecord.checkOutAt) {
    redirect("/member/presensi?success=done");
  }

  if (existingRecord?.checkInAt && !existingRecord.checkOutAt) {
    const checkoutEligibility = getCheckoutEligibility({
      checkInAt: existingRecord.checkInAt,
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

    revalidatePersonalAttendance(currentUser.role);
    const dashboardPath = `${getDashboardPath(currentUser.role)}/presensi`;
    if (result.count === 1) {
      redirect(`${dashboardPath}?success=checkout`);
    } else {
      redirect(`${dashboardPath}?success=done`);
    }
  }

  if (!existingRecord || !existingRecord.checkInAt) {
    const unfinishedRecord = await prisma.attendanceRecord.findFirst({
      where: {
        userId: currentUser.id,
        checkInAt: { not: null },
        checkOutAt: null,
        attendanceDate: { lt: attendanceDate },
      },
      select: { id: true },
    });

    if (unfinishedRecord) {
      redirect("/member/presensi?error=missing-checkout");
    }
  }

  const scheduledMinutes = timeToMinutes(policy?.checkInTime, "08:00");
  const graceMinutes = policy?.graceMinutes ?? 10;
  const currentMinutes = getJakartaMinutes(now);
  const alphaCutoffMinutes = timeToMinutes(
    policy?.alphaCutoffTime,
    "12:00"
  );

  if (currentMinutes >= alphaCutoffMinutes) {
    if (!existingRecord) {
      await prisma.$transaction(async (tx) => {
        const result = await tx.attendanceRecord.createMany({
          data: {
            userId: currentUser.id,
            attendanceDate,
            ownerStudioId: currentUser.defaultStudioId ?? currentStudioId,
            locationStudioId: currentStudioId,
            workMode: "WFO",
            status: "ALPHA",
            locationValidationStatus,
            checkInLatitude: userLat,
            checkInLongitude: userLng,
            distanceMeters: distance,
            absenceBalanceApplied: true,
          },
          skipDuplicates: true,
        });
        if (result.count > 0) {
          await tx.user.update({
            where: { id: currentUser.id },
            data: { workDayBalance: { decrement: 1 } },
          });
        }
      });
    }

    revalidatePersonalAttendance(currentUser.role);
    redirect("/member/presensi?error=alpha");
  }

  if (
    existingRecord &&
    !existingRecord.checkInAt &&
    !["PRESENT", "ON_TIME", "LATE"].includes(existingRecord.status)
  ) {
    redirect("/member/presensi?error=mode");
  }

  const rawLateMinutes = Math.max(0, currentMinutes - scheduledMinutes);
  const status = rawLateMinutes > graceMinutes ? "LATE" : "ON_TIME";
  const lateMinutes = status === "LATE" ? rawLateMinutes : 0;

  if (existingRecord && !existingRecord.checkInAt) {
    await prisma.attendanceRecord.updateMany({
      where: {
        id: existingRecord.id,
        checkInAt: null,
      },
      data: {
        workMode: "WFO",
        status,
        checkInAt: now,
        ownerStudioId: currentUser.defaultStudioId ?? currentStudioId,
        locationStudioId: currentStudioId,
        locationValidationStatus,
        checkInLatitude: userLat,
        checkInLongitude: userLng,
        distanceMeters: distance,
        lateMinutes,
      },
    });
  } else {
    try {
      await prisma.attendanceRecord.create({
        data: {
          userId: currentUser.id,
          attendanceDate,
          ownerStudioId: currentUser.defaultStudioId ?? currentStudioId,
          locationStudioId: currentStudioId,
          workMode: "WFO",
          status,
          checkInAt: now,
          locationValidationStatus,
          checkInLatitude: userLat,
          checkInLongitude: userLng,
          distanceMeters: distance,
          lateMinutes,
          createdById: currentUser.id,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        redirect("/member/presensi?success=checkin");
      }

      throw error;
    }
  }

  revalidatePersonalAttendance(currentUser.role);
  redirect("/member/mood");
}
