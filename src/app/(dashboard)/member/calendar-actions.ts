"use server";

import { requireUser } from "@/lib/auth";
import {
  getPersonalWorkCalendarMonthData,
  type PersonalCalendarMonthData,
} from "@/data/calendar";

export type { PersonalCalendarMonthData };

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
