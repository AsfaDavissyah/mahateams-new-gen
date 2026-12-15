"use server";

// Attendance flow via office QR scanner (F4 §4 split dari qr-login.ts).
// Autentikasi (PIN/session) ada di qr-login.ts & pin.ts — file ini jalan
// SETELAH user terautentikasi.

import { clearSession, getDashboardPath } from "@/lib/auth/auth";
import { CACHE_TAGS, expireTag } from "@/lib/infra/cache-tags";
import {
  dateOnlyFromKey,
  getDayOfWeek,
  getJakartaDateKey,
  getJakartaMinutes,
  timeToMinutes,
} from "@/lib/attendance/attendance-time";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/attendance/checkout-policy";
import { prisma } from "@/lib/infra/prisma";
import { findLatestMissedCheckoutRecord } from "@/lib/attendance/missed-checkout-notify";
import { isExtraWorkday } from "@/lib/calendar/workday-balance";

type QrUser = {
  id: string;
  name: string;
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  defaultStudioId: string | null;
};

type QrAttendanceInput = {
  action?: string;
  latitude?: number;
  longitude?: number;
};

type QrAuthResult = {
  success: boolean;
  message?: string;
  warning?: string;
  info?: string;
  error?: string;
  redirectUrl?: string;
};

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const earthRadiusMeters = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusMeters * c;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export async function attendWithQrFlow(
  user: QrUser,
  input: QrAttendanceInput,
  completeQrAuthentication: <T>(result: T) => Promise<T>
): Promise<QrAuthResult> {
  const action = input.action;

  // Check active placement
  const activePlacement = await prisma.placement.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
    },
    select: {
      studioId: true,
    },
  });
  const currentStudioId = activePlacement?.studioId ?? user.defaultStudioId;

  if (!currentStudioId) {
    return completeQrAuthentication({ success: true, redirectUrl: getDashboardPath(user.role) });
  }

  const userLat = typeof input.latitude === "number" ? input.latitude : null;
  const userLng = typeof input.longitude === "number" ? input.longitude : null;

  if (userLat === null || userLng === null || Number.isNaN(userLat) || Number.isNaN(userLng)) {
    return { success: false, error: "Location access is required for WFO attendance." };
  }

  const now = new Date();
  const todayKey = getJakartaDateKey(now);
  const attendanceDate = dateOnlyFromKey(todayKey);
  const dayOfWeek = getDayOfWeek(todayKey);

  // 2. Ambil data jadwal, aturan libur, pengajuan, dan status kehadiran hari ini
  const [personalSchedule, weeklyRule, holiday, replacementWorkday, approvedRequest, existingRecord, policy, studio] = await Promise.all([
    prisma.personalWorkSchedule.findUnique({
      where: {
        userId_workDate: {
          userId: user.id,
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
    prisma.request.findFirst({
      where: {
        userId: user.id,
        status: "APPROVED",
        startDate: { lte: attendanceDate },
        endDate: { gte: attendanceDate },
      },
      select: {
        type: true,
      },
    }),
    prisma.attendanceRecord.findUnique({
      where: {
        userId_attendanceDate: {
          userId: user.id,
          attendanceDate,
        },
      },
      select: {
        id: true,
        workMode: true,
        status: true,
        checkInAt: true,
        checkOutAt: true,
        wfhReport: true,
      },
    }),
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
    prisma.studio.findUnique({
      where: { id: currentStudioId },
      select: {
        latitude: true,
        longitude: true,
        radiusMeters: true,
      },
    }),
  ]);

  if (!studio || studio.latitude === null || studio.longitude === null) {
    return { success: false, error: "Studio GPS location incomplete. Please contact Admin." };
  }

  const distance = calculateDistance(userLat, userLng, studio.latitude, studio.longitude);
  const radiusMeters = studio.radiusMeters ?? 100;

  if (distance > radiusMeters) {
    return {
      success: false,
      error: "Attendance cannot be recorded outside the studio radius.",
    };
  }

  const locationValidationStatus = "INSIDE_RADIUS";

  // A. Jika sudah melakukan check-in WFH hari ini, blok WFO scan
  if (existingRecord?.workMode === "WFH" && existingRecord.checkInAt) {
    return completeQrAuthentication({
      success: true,
      info: "You have already checked in for WFH today. Please proceed to the dashboard to submit your report.",
      redirectUrl: getDashboardPath(user.role),
    });
  }

  // B. Jika ada pengajuan Izin/Sakit/Cuti yang disetujui untuk hari ini
  if (approvedRequest) {
    const requestLabel =
      approvedRequest.type === "SICK"
        ? "Sick Leave"
        : approvedRequest.type === "LEAVE"
          ? "Annual Leave"
          : approvedRequest.type === "DISPENSATION"
            ? "Dispensation"
            : "Personal Leave";
    return completeQrAuthentication({
      success: true,
      info: `Your schedule today is ${requestLabel}.`,
      redirectUrl: getDashboardPath(user.role),
    });
  }

  // C. Jika hari ini adalah Hari Libur Nasional / Cuti Bersama atau Libur Mingguan (dan tidak ada jadwal WFO khusus / Hari Pengganti)
  const isHardHoliday = holiday?.type === "NATIONAL_HOLIDAY" || holiday?.type === "COMPANY_LEAVE";
  const isOptionalWorkday = (weeklyRule?.isOptional || (dayOfWeek === 1 && !weeklyRule)) && !isHardHoliday && personalSchedule?.workMode !== "WFH";
  const isWeekendOrHoliday =
    ((holiday && !replacementWorkday) ||
      (weeklyRule?.isWorkday === false && personalSchedule?.workMode !== "WFO" && !replacementWorkday)) &&
    !isOptionalWorkday;
  if (isWeekendOrHoliday) {
    return completeQrAuthentication({
      success: true,
      info: "Today is a Holiday / Off Day.",
      redirectUrl: getDashboardPath(user.role),
    });
  }

  // D. Jika hari ini terjadwal WFH, blokir WFO QR scan
  if (personalSchedule?.workMode === "WFH") {
    return completeQrAuthentication({
      success: true,
      info: "Today you are scheduled for WFH. Please check in from your Dashboard.",
      redirectUrl: getDashboardPath(user.role),
    });
  }

  // E. Proses WFO Attendance
  if (!existingRecord) {
    // Check-in WFO
    const scheduledMinutes = timeToMinutes(policy?.checkInTime, "08:00");
    const graceMinutes = policy?.graceMinutes ?? 10;
    const currentMinutes = getJakartaMinutes(now);
    const alphaCutoffMinutes = timeToMinutes(policy?.alphaCutoffTime, "12:00");

    if (currentMinutes >= alphaCutoffMinutes) {
      await prisma.$transaction(async (tx) => {
        await tx.attendanceRecord.create({
          data: {
            userId: user.id,
            attendanceDate,
            ownerStudioId: user.defaultStudioId ?? currentStudioId,
            locationStudioId: currentStudioId,
            workMode: "WFO",
            status: "ALPHA",
            locationValidationStatus,
            checkInLatitude: userLat,
            checkInLongitude: userLng,
            distanceMeters: distance,
            absenceBalanceApplied: true,
            createdById: user.id,
          },
        });
        await tx.user.update({
          where: { id: user.id },
          data: { workDayBalance: { decrement: 1 } },
        });
      });

      expireTag(CACHE_TAGS.userSession(user.id));

      return completeQrAuthentication({
        success: true,
        warning: "Attendance cutoff time (12:00 PM) has passed. Status recorded as Alpha.",
        redirectUrl: getDashboardPath(user.role),
      });
    }

    const rawLateMinutes = Math.max(0, currentMinutes - scheduledMinutes);
    const status = rawLateMinutes > graceMinutes ? "LATE" : "ON_TIME";
    const lateMinutes = status === "LATE" ? rawLateMinutes : 0;

    await prisma.attendanceRecord.create({
      data: {
        userId: user.id,
        attendanceDate,
        ownerStudioId: user.defaultStudioId ?? currentStudioId,
        locationStudioId: currentStudioId,
        workMode: "WFO",
        status,
        checkInAt: now,
        locationValidationStatus,
        checkInLatitude: userLat,
        checkInLongitude: userLng,
        distanceMeters: distance,
        lateMinutes,
        createdById: user.id,
      },
    });

    const missedRecord = await findLatestMissedCheckoutRecord(user.id, attendanceDate);
    const successMsg = status === "LATE"
      ? `WFO Check-in successful (${lateMinutes} mins late).`
      : "WFO Check-in successful (On Time).";

    expireTag(CACHE_TAGS.userSession(user.id));

    return completeQrAuthentication({
      success: true,
      ...(missedRecord
        ? {
            warning: `${successMsg} Reminder: You missed check-out on ${formatDate(missedRecord.attendanceDate)}. You can submit a correction later.`,
            redirectUrl: `/member/mood?missedRecordId=${missedRecord.id}`,
          }
        : {
            message: successMsg,
            redirectUrl: "/member/mood",
          }),
    });
  } else {
    // Check-out WFO
    if (existingRecord.checkInAt && existingRecord.checkOutAt) {
      await clearSession();
      return {
        success: true,
        message: "You have already checked out today.",
        redirectUrl: "/login?success=done",
      };
    }

    if (existingRecord.checkInAt && !existingRecord.checkOutAt) {
      if (action === "checkout") {
        if (existingRecord.workMode !== "WFH" && (!existingRecord.wfhReport || !existingRecord.wfhReport.trim())) {
          return {
            success: false,
            error: "Your WFO Journal must be completed and saved before check-out.",
          };
        }

        const checkoutEligibility = getCheckoutEligibility({
          checkInAt: existingRecord.checkInAt,
          now,
          policy,
        });

        if (!checkoutEligibility.isAllowed) {
          return {
            success: false,
            error: `Check-out opens at ${formatMinutesAsClock(checkoutEligibility.allowedCheckoutMinutes)}. ${checkoutEligibility.remainingMinutes} minutes remaining.`,
          };
        }

        await prisma.$transaction(async (tx) => {
          const extraWorkday = await isExtraWorkday(attendanceDate, currentStudioId);
          const record = await tx.attendanceRecord.findUnique({
            where: { id: existingRecord.id },
            select: { extraWorkdayBalanceApplied: true },
          });
          const applyExtra = extraWorkday && !record?.extraWorkdayBalanceApplied;

          await tx.attendanceRecord.update({
            where: { id: existingRecord.id },
            data: {
              checkOutAt: now,
              checkOutLatitude: userLat,
              checkOutLongitude: userLng,
              locationValidationStatus,
              distanceMeters: distance,
              earlyCheckoutMinutes: checkoutEligibility.earlyCheckoutMinutes,
              ...(applyExtra && { extraWorkdayBalanceApplied: true }),
              updatedAt: now,
            },
          });

          if (applyExtra) {
            await tx.user.update({
              where: { id: user.id },
              data: {
                workDayBalance: {
                  increment: 1,
                },
              },
            });
          }
        });
        await clearSession();
        expireTag(CACHE_TAGS.userSession(user.id));
        return {
          success: true,
          message: "WFO Check-out successful.",
          redirectUrl: "/login?success=checkout",
        };
      }

      // Hanya login kembali ke dashboard tanpa mengubah status check-in yang sudah ada
      return completeQrAuthentication({
        success: true,
        message: "Already checked in today. Opening dashboard...",
        redirectUrl: getDashboardPath(user.role),
      });
    }

    // fallback jika status record aneh
    return completeQrAuthentication({ success: true, redirectUrl: getDashboardPath(user.role) });
  }
}
