"use server";

// Action presensi WFH: check-in (work plan) + check-out (work report). (F4 §4 split)

import { redirect } from "next/navigation";
import { getDashboardPath, requireAnyRole } from "@/lib/auth";
import {
  dateOnlyFromKey,
  getJakartaDateKey,
  getJakartaMinutes,
  timeToMinutes,
} from "@/lib/attendance-time";
import { prisma } from "@/lib/prisma";
import { isExtraWorkday } from "@/lib/workday-balance";
import { getActivePlacementStudioId, isUniqueConstraintError, revalidatePersonalAttendance } from "./_shared";

export async function submitWfhAttendanceAction(formData: FormData) {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);
  const dashboardPath = getDashboardPath(currentUser.role);

  const currentStudioId = await getActivePlacementStudioId(
    currentUser.id,
    currentUser.defaultStudioId
  );

  if (!currentStudioId) {
    redirect(`${dashboardPath}?error=studio`);
  }

  const now = new Date();
  const todayKey = getJakartaDateKey(now);
  const attendanceDate = dateOnlyFromKey(todayKey);

  // 1. Ambil jadwal personal hari ini
  const personalSchedule = await prisma.personalWorkSchedule.findUnique({
    where: {
      userId_workDate: {
        userId: currentUser.id,
        workDate: attendanceDate,
      },
    },
    select: {
      workMode: true,
    },
  });

  if (personalSchedule?.workMode !== "WFH") {
    redirect(`${dashboardPath}?error=mode`);
  }

  // 2. Cari record kehadiran hari ini
  const existingRecord = await prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: {
        userId: currentUser.id,
        attendanceDate,
      },
    },
    select: {
      id: true,
      checkInAt: true,
      checkOutAt: true,
      absenceBalanceApplied: true,
      status: true,
    },
  });

  // 3. Proses check-in atau check-out
  const isCheckIn = !existingRecord || !existingRecord.checkInAt;

  if (isCheckIn) {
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
      redirect(`${dashboardPath}?error=missing-checkout`);
    }

    // Check-in WFH
    const wfhPlan = String(formData.get("wfhPlan") ?? "").trim();
    if (!wfhPlan) {
      throw new Error("WFH work plan is required.");
    }

    if (existingRecord) {
      await prisma.$transaction(async (tx) => {
        await tx.attendanceRecord.update({
          where: { id: existingRecord.id },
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

        if (existingRecord.absenceBalanceApplied) {
          await tx.user.update({
            where: { id: currentUser.id },
            data: {
              workDayBalance: {
                increment: 1,
              },
            },
          });
        }
      });
    } else {
      try {
        await prisma.attendanceRecord.create({
          data: {
            userId: currentUser.id,
            attendanceDate,
            ownerStudioId: currentUser.defaultStudioId ?? currentStudioId,
            locationStudioId: currentStudioId,
            workMode: "WFH",
            status: "WFH",
            checkInAt: now,
            wfhPlan,
            locationValidationStatus: "NOT_REQUIRED",
            createdById: currentUser.id,
          },
        });
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          redirect(`${dashboardPath}?success=checkin`);
        }
        throw error;
      }
    }

    revalidatePersonalAttendance(currentUser.role);
    redirect("/member/mood");
  } else {
    // Check-out WFH
    if (existingRecord.checkInAt && existingRecord.checkOutAt) {
      redirect(`${dashboardPath}?success=done`);
    }

    const wfhReport = String(formData.get("wfhReport") ?? "").trim();
    if (!wfhReport) {
      throw new Error("WFH work report is required.");
    }

    const policy = await prisma.attendancePolicy.findFirst({
      where: {
        studioId: currentStudioId,
        isActive: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        checkOutTime: true,
      },
    });

    const scheduledCheckoutMinutes = timeToMinutes(policy?.checkOutTime, "16:00");
    const currentMinutes = getJakartaMinutes(now);
    const earlyCheckoutMinutes = Math.max(0, scheduledCheckoutMinutes - currentMinutes);

    await prisma.$transaction(async (tx) => {
      const extraWorkday = await isExtraWorkday(attendanceDate, currentStudioId);
      const record = await tx.attendanceRecord.findUnique({
        where: { id: existingRecord.id },
        select: { extraWorkdayBalanceApplied: true },
      });
      const applyExtra = extraWorkday && !record?.extraWorkdayBalanceApplied;

      await tx.attendanceRecord.update({
        where: {
          id: existingRecord.id,
        },
        data: {
          checkOutAt: now,
          wfhReport,
          earlyCheckoutMinutes,
          ...(applyExtra && { extraWorkdayBalanceApplied: true }),
          updatedAt: now,
        },
      });

      if (applyExtra) {
        await tx.user.update({
          where: { id: currentUser.id },
          data: {
            workDayBalance: {
              increment: 1,
            },
          },
        });
      }
    });

    revalidatePersonalAttendance(currentUser.role);
    redirect(`${dashboardPath}?success=checkout`);
  }
}
