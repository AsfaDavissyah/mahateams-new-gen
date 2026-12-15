"use server";

import { requireUser } from "@/lib/auth/auth";
import { getPersonalWorkCalendarMonthData } from "@/data/calendar";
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
    monthKey
  );
}
