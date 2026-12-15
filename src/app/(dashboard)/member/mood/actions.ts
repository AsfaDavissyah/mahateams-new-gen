"use server";

import { requireUser } from "@/lib/auth/auth";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { isValidMoodKey } from "@/lib/signals/moods";
import { prisma } from "@/lib/infra/prisma";
import {
  revalidateAttendance,
  revalidateMood,
  revalidatePickets,
  revalidatePayslips,
  revalidateRoles,
  revalidateSettings,
  revalidateSuperAdmin,
} from "@/lib/infra/revalidate";

export async function submitAttendanceMoodAction(formData: FormData) {
  const currentUser = await requireUser();
  const rawMood = String(formData.get("mood") ?? formData.get("currentMood") ?? "").trim().toUpperCase();
  const moodNote = String(formData.get("moodNote") ?? "").trim().slice(0, 280) || null;

  if (!rawMood || !isValidMoodKey(rawMood)) {
    throw new Error("Invalid mood selection.");
  }

  const todayKey = getJakartaDateKey(new Date());
  const todayDate = dateOnlyFromKey(todayKey);

  const todayRecord = await prisma.attendanceRecord.findUnique({
    where: {
      userId_attendanceDate: {
        userId: currentUser.id,
        attendanceDate: todayDate,
      },
    },
  });

  if (!todayRecord) {
    throw new Error("You have not checked in today.");
  }

  const now = new Date();

  await prisma.$transaction([
    prisma.attendanceRecord.update({
      where: { id: todayRecord.id },
      data: {
        mood: rawMood,
        moodNote,
        moodSubmittedAt: now,
      },
    }),
    prisma.user.update({
      where: { id: currentUser.id },
      data: {
        currentMood: rawMood,
        moodNote,
      },
    }),
  ]);

  revalidateAttendance(currentUser.id);
  revalidateSuperAdmin();
  revalidateMood(currentUser.id);
  revalidateRoles();
  revalidatePickets();
  revalidatePayslips();
  revalidateSettings();

  return { success: true };
}
