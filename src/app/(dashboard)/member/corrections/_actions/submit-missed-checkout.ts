"use server";

import { getDashboardPath, requireAnyRole } from "@/lib/auth/auth";
import { dateOnlyFromKey, getJakartaDateKey, timeToMinutes } from "@/lib/attendance/attendance-time";
import {
  computeScheduledDurationMinutes,
  formatJakartaHHmm,
  isMissedCheckout,
  serializeMissedCheckoutPrompt,
  type MissedCheckoutPromptData,
} from "@/lib/attendance/missed-checkout";
import { findUnresolvedMissedCheckoutRecord } from "@/lib/attendance/missed-checkout-notify";
import { prisma } from "@/lib/infra/prisma";
import { revalidateDashboard, revalidateRequests } from "@/lib/infra/revalidate";
import { attendWithQrFlow } from "@/app/(auth)/login/_actions/qr-attend";

const TIME_PATTERN = /^\d{2}:\d{2}$/;

export async function submitMissedCheckoutCorrectionAction(input: {
  recordId: string;
  proposedCheckOutTime: string;
  reason: string;
  wfhReport?: string;
  autoCheckIn?: {
    action?: string;
    latitude: number;
    longitude: number;
  };
}): Promise<{
  success: boolean;
  error?: string;
  nextMissedRecord?: MissedCheckoutPromptData | null;
  redirectUrl?: string;
  warning?: string;
  info?: string;
  message?: string;
}> {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);
  const recordId = input.recordId.trim();
  const proposedCheckOutTime = input.proposedCheckOutTime.trim();
  const reason = input.reason.trim();
  const submittedReport = input.wfhReport?.trim() ?? "";

  if (!recordId || !TIME_PATTERN.test(proposedCheckOutTime) || !reason) {
    return { success: false, error: "Check-out time and reason are required." };
  }

  const record = await prisma.attendanceRecord.findUnique({
    where: { id: recordId },
    select: {
      id: true,
      userId: true,
      attendanceDate: true,
      status: true,
      workMode: true,
      checkInAt: true,
      checkOutAt: true,
      wfhPlan: true,
      wfhReport: true,
      ownerStudioId: true,
      locationStudioId: true,
      corrections: {
        where: { status: { in: ["PENDING", "APPROVED"] } },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!record || record.userId !== currentUser.id) {
    return { success: false, error: "Attendance record not found." };
  }

  if (!isMissedCheckout(record) || !record.checkInAt) {
    return { success: false, error: "This record does not require a missed check-out correction." };
  }

  if (record.corrections.length > 0) {
    return { success: false, error: "A correction request is already pending or approved for this date." };
  }

  const existingReport = record.wfhReport?.trim() ?? "";
  if (!existingReport && !submittedReport) {
    return {
      success: false,
      error:
        record.workMode === "WFH"
          ? "WFH work report is required because no report was saved."
          : "WFO work journal is required because no journal was saved.",
    };
  }

  const targetStudioId = record.ownerStudioId || record.locationStudioId || currentUser.defaultStudioId;
  const policy = targetStudioId
    ? await prisma.attendancePolicy.findFirst({
        where: { studioId: targetStudioId, isActive: true },
        orderBy: { createdAt: "desc" },
        select: { checkInTime: true, checkOutTime: true },
      })
    : null;

  const proposedCheckInTime = formatJakartaHHmm(record.checkInAt);
  const scheduledDurationMinutes = computeScheduledDurationMinutes(policy);
  const actualDurationMinutes =
    timeToMinutes(proposedCheckOutTime, "16:00") - timeToMinutes(proposedCheckInTime, "08:00");

  if (actualDurationMinutes < scheduledDurationMinutes) {
    const reqHours = (scheduledDurationMinutes / 60).toFixed(scheduledDurationMinutes % 60 === 0 ? 0 : 1);
    return {
      success: false,
      error: `Check-out time must satisfy at least ${reqHours} working hours from check-in (${proposedCheckInTime}).`,
    };
  }

  const nextStatus = record.status === "PRESENT" ? "ON_TIME" : record.status;

  await prisma.attendanceCorrection.create({
    data: {
      attendanceRecordId: record.id,
      requestedById: currentUser.id,
      previousStatus: record.status,
      newStatus: nextStatus,
      proposedCheckInTime,
      proposedCheckOutTime,
      wfhPlan: record.workMode === "WFH" ? (record.wfhPlan ?? "-") : null,
      wfhReport: existingReport ? existingReport : submittedReport,
      reason,
      status: "PENDING",
    },
  });

  // Trim revalidation on PENDING: only requests + dashboard, avoid heavy report SSR invalidation.
  revalidateRequests();
  revalidateDashboard(currentUser.role, currentUser.id);

  const todayDate = dateOnlyFromKey(getJakartaDateKey());
  const nextMissedRaw = await findUnresolvedMissedCheckoutRecord(currentUser.id, todayDate);
  const nextMissedRecord = serializeMissedCheckoutPrompt(nextMissedRaw, policy);

  if (nextMissedRecord) {
    return { success: true, nextMissedRecord };
  }

  if (input.autoCheckIn) {
    const qrResult = await attendWithQrFlow(
      {
        id: currentUser.id,
        name: currentUser.name,
        role: currentUser.role,
        defaultStudioId: currentUser.defaultStudioId,
      },
      {
        action: input.autoCheckIn.action,
        latitude: input.autoCheckIn.latitude,
        longitude: input.autoCheckIn.longitude,
      },
      async <T>(result: T) => result,
    );

    if (!qrResult.success) {
      return {
        success: false,
        error: qrResult.error || "Correction saved, but today's check-in failed. Please scan again.",
      };
    }

    return {
      success: true,
      nextMissedRecord: null,
      redirectUrl: qrResult.redirectUrl || getDashboardPath(currentUser.role),
      warning: qrResult.warning,
      info: qrResult.info,
      message: qrResult.message,
    };
  }

  return { success: true, nextMissedRecord: null };
}
