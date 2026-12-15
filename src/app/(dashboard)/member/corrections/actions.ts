"use server";

import { redirect } from "next/navigation";
import { requireAnyRole } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { revalidateAttendanceRiwayat, revalidateRequests } from "@/lib/infra/revalidate";
import { getJakartaDateKey, timeToMinutes } from "@/lib/attendance/attendance-time";
import { isMissedCheckout } from "@/lib/attendance/missed-checkout";
import { getMaxCorrectionDays } from "@/lib/signals/default-help-rules";

export async function createCorrectionAction(formData: FormData) {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);

  const recordId = String(formData.get("recordId") ?? "");
  const newStatus = String(formData.get("newStatus") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  let proposedCheckInTime = String(formData.get("proposedCheckInTime") ?? "") || null;
  let proposedCheckOutTime = String(formData.get("proposedCheckOutTime") ?? "") || null;
  const wfhPlan = String(formData.get("wfhPlan") ?? "").trim() || null;
  const wfhReport = String(formData.get("wfhReport") ?? "").trim() || null;

  // Validate fields
  const validStatuses = [
    "PRESENT",
    "ON_TIME",
    "LATE",
    "WFH",
    "PERMISSION",
    "SICK",
    "DISPENSATION",
    "LEAVE",
    "ALPHA",
  ];

  if (!recordId || !validStatuses.includes(newStatus) || !reason) {
    redirect("/member/corrections?error=missing-fields");
  }

  if ((newStatus === "LEAVE" || newStatus === "WFH") && currentUser.memberStatus === "INTERN") {
    redirect("/member/corrections?error=intern-wfh");
  }

  const isPhysicalCorrection = newStatus === "ON_TIME" || newStatus === "LATE";
  const isWfhCorrection = newStatus === "WFH";

  if (isPhysicalCorrection || isWfhCorrection) {
    if (!proposedCheckInTime || !/^\d{2}:\d{2}$/.test(proposedCheckInTime)) {
      redirect("/member/corrections?error=missing-fields");
    }

    if (proposedCheckOutTime && !/^\d{2}:\d{2}$/.test(proposedCheckOutTime)) {
      redirect("/member/corrections?error=missing-fields");
    }
  } else {
    proposedCheckInTime = null;
    proposedCheckOutTime = null;
  }

  if (isWfhCorrection) {
    if (!wfhPlan || !wfhReport || !proposedCheckOutTime) {
      redirect("/member/corrections?error=missing-fields");
    }
  }

  // Handle optional file attachment (Base64 for serverless compatibility)
  const file = formData.get("attachment") as File | null;
  let attachmentUrl: string | null = null;

  if (file && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) {
      redirect("/member/corrections?error=file-size");
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64 = buffer.toString("base64");
      attachmentUrl = `data:${file.type};base64,${base64}`;
    } catch {
      redirect("/member/corrections?error=upload-failed");
    }
  }

  if ((newStatus === "DISPENSATION" || newStatus === "SICK") && !attachmentUrl) {
    redirect("/member/corrections?error=attachment-required");
  }

  // Fetch the attendance record
  const record = await prisma.attendanceRecord.findUnique({
    where: { id: recordId },
  });

  if (!record) {
    redirect("/member/corrections?error=not-found");
  }

  // Validate ownership
  if (record.userId !== currentUser.id) {
    redirect("/member/corrections?error=unauthorized");
  }

  // Validate time limit
  const maxCorrectionDays = await getMaxCorrectionDays();
  const todayKey = getJakartaDateKey(new Date());
  const todayMidnight = new Date(`${todayKey}T00:00:00.000Z`);
  const recordDate = new Date(record.attendanceDate);
  const diffTime = todayMidnight.getTime() - recordDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0 || (diffDays > maxCorrectionDays && !isMissedCheckout(record))) {
    redirect("/member/corrections?error=out-of-range");
  }

  if ((isPhysicalCorrection || isWfhCorrection) && diffDays > 0 && !proposedCheckOutTime) {
    redirect("/member/corrections?error=missing-checkout");
  }

  // Validate scheduled duration matching for physical attendance
  if (isPhysicalCorrection && proposedCheckInTime && proposedCheckOutTime) {
    const targetStudioId = record.ownerStudioId || record.locationStudioId || currentUser.defaultStudioId;
    const policy = targetStudioId
      ? await prisma.attendancePolicy.findFirst({
          where: { studioId: targetStudioId, isActive: true },
          orderBy: { createdAt: "desc" },
          select: { checkInTime: true, checkOutTime: true },
        })
      : null;

    const scheduledInMinutes = timeToMinutes(policy?.checkInTime, "08:00");
    const scheduledOutMinutes = timeToMinutes(policy?.checkOutTime, "16:00");
    const scheduledDurationMinutes = Math.max(60, scheduledOutMinutes - scheduledInMinutes);

    const proposedInMinutes = timeToMinutes(proposedCheckInTime, "08:00");
    const proposedOutMinutes = timeToMinutes(proposedCheckOutTime, "16:00");
    const proposedDurationMinutes = proposedOutMinutes - proposedInMinutes;

    if (proposedDurationMinutes < scheduledDurationMinutes) {
      redirect("/member/corrections?error=insufficient-duration");
    }
  }

  // Check for existing pending corrections for this record
  const existingPending = await prisma.attendanceCorrection.findFirst({
    where: {
      attendanceRecordId: recordId,
      status: "PENDING",
    },
  });

  if (existingPending) {
    redirect("/member/corrections?error=already-pending");
  }

  // Create correction request
  await prisma.attendanceCorrection.create({
    data: {
      attendanceRecordId: recordId,
      requestedById: currentUser.id,
      previousStatus: record.status,
      previousWorkMode: record.workMode,
      previousCheckInAt: record.checkInAt,
      previousCheckOutAt: record.checkOutAt,
      previousLateMinutes: record.lateMinutes,
      previousExtraWorkdayBalanceApplied: record.extraWorkdayBalanceApplied,
      previousAbsenceBalanceApplied: record.absenceBalanceApplied,
      newStatus: newStatus as typeof record.status,
      proposedCheckInTime,
      proposedCheckOutTime,
      wfhPlan: isWfhCorrection ? wfhPlan : null,
      wfhReport: isWfhCorrection ? wfhReport : null,
      reason,
      attachmentUrl,
      status: "PENDING",
    },
  });

  // Trigger non-blocking email notification to studio
  const targetStudioId = record.ownerStudioId || record.locationStudioId || currentUser.defaultStudioId;
  if (targetStudioId) {
    const { sendStudioCorrectionNotification } = await import("@/lib/signals/studio-notification-email");
    const { waitUntil } = await import("@vercel/functions");
    waitUntil(
      sendStudioCorrectionNotification({
        userName: currentUser.name,
        userEmail: currentUser.email,
        studioId: targetStudioId,
        previousStatus: record.status || "UNKNOWN",
        newStatus,
        attendanceDate: record.attendanceDate,
        proposedCheckInTime,
        proposedCheckOutTime,
        reason,
        attachmentUrl,
      })
    );
  }

  revalidateRequests();
  revalidateAttendanceRiwayat();
  redirect("/member/corrections?success=created");
}

export async function cancelCorrectionAction(formData: FormData) {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);
  const correctionId = String(formData.get("correctionId") ?? "");

  const correction = await prisma.attendanceCorrection.findUnique({
    where: { id: correctionId },
  });

  if (!correction) {
    redirect("/member/corrections?error=not-found");
  }

  if (correction.requestedById !== currentUser.id) {
    redirect("/member/corrections?error=unauthorized");
  }

  if (correction.status !== "PENDING") {
    redirect("/member/corrections?error=already-processed");
  }

  await prisma.attendanceCorrection.delete({
    where: { id: correctionId },
  });

  revalidateRequests();
  revalidateAttendanceRiwayat();
  redirect("/member/corrections?success=cancelled");
}
