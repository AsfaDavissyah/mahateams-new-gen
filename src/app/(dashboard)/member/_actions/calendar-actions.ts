"use server";

import { getPersonalAttendanceRecordByDate } from "@/data/attendance-history";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
import { getProfileMonthlySummary } from "@/data/profile";
import { requireUser } from "@/lib/auth/auth";
import type { PersonalCalendarMonthData } from "@/lib/calendar/calendar";

export async function fetchPersonalWorkCalendarMonthAction({
  monthKey,
}: {
  monthKey: string;
}): Promise<PersonalCalendarMonthData> {
  const currentUser = await requireUser();
  return getPersonalWorkCalendarMonthData(
    currentUser.id,
    currentUser.defaultStudioId,
    monthKey,
  );
}

export async function fetchPersonalMonthlySummaryAction({
  monthKey,
}: {
  monthKey: string;
}) {
  const currentUser = await requireUser();
  return getProfileMonthlySummary(currentUser.id, monthKey);
}

export async function fetchPersonalAttendanceDetailByDateAction({
  dateKey,
}: {
  dateKey: string;
}) {
  const currentUser = await requireUser();
  return getPersonalAttendanceRecordByDate(currentUser.id, dateKey);
}
