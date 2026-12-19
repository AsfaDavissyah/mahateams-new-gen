"use server";

import { getProfileMonthlySummary } from "@/data/profile";
import { requireUser } from "@/lib/auth/auth";

export async function fetchProfileMonthSummaryAction({
  monthKey,
}: {
  monthKey: string;
}) {
  const user = await requireUser();
  return getProfileMonthlySummary(user.id, monthKey);
}
