import { Prisma } from "@/generated/prisma/client";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { prisma } from "@/lib/infra/prisma";
import type { AppRole } from "@/lib/auth/auth";

export type UserContext = {
  id: string;
  role: AppRole;
  defaultStudioId?: string | null;
  activeStudioId?: string | null;
};

export type BirthdaySignal = {
  id: string;
  name: string;
  defaultStudioName: string | null;
  defaultStudioId: string | null;
};

export type MoodSignalSummary = {
  totalCheckedIn: number;
  sharedMoodCount: number;
  mostCommonMood: string | null;
};

export type EventSignal = {
  id: string;
  title: string;
  type: string;
  startDate: Date;
  endDate: Date;
  studioName?: string | null;
};

export type InternExpiringSignal = {
  id: string;
  userId: string;
  name: string;
  email: string;
  program: string;
  institution: string;
  endDate: Date;
  daysRemaining: number;
  isGracePeriod: boolean;
  isOverdue: boolean;
  defaultStudioName: string | null;
  defaultStudioId: string | null;
  mentorName: string | null;
};

export type DailySignals = {
  birthdays: BirthdaySignal[];
  moodSummary: MoodSignalSummary;
  events: EventSignal[];
  internExpirations: InternExpiringSignal[];
};

export async function getTodayBirthdaySignals(user: UserContext): Promise<BirthdaySignal[]> {
  const targetStudioId = user.activeStudioId ?? user.defaultStudioId;
  const todayKey = getJakartaDateKey(new Date());
  const [, monthStr, dayStr] = todayKey.split("-");
  const targetMonth = parseInt(monthStr, 10);
  const targetDay = parseInt(dayStr, 10);

  const studioFilter =
    user.role !== "SUPER_ADMIN" && targetStudioId
      ? Prisma.sql`AND (u."defaultStudioId" = ${targetStudioId} OR EXISTS (
          SELECT 1 FROM "Placement" p
          WHERE p."userId" = u.id AND p."studioId" = ${targetStudioId} AND p.status = 'ACTIVE'
        ))`
      : Prisma.empty;

  const birthdayUsers = await prisma.$queryRaw<
    Array<{
      id: string;
      name: string;
      defaultStudioId: string | null;
      defaultStudioName: string | null;
    }>
  >(Prisma.sql`
    SELECT u.id, u.name, u."defaultStudioId", s.name AS "defaultStudioName"
    FROM "User" u
    LEFT JOIN "Studio" s ON s.id = u."defaultStudioId"
    WHERE u."accountStatus" = 'ACTIVE'
      AND u."birthDate" IS NOT NULL
      AND EXTRACT(MONTH FROM u."birthDate") = ${targetMonth}
      AND EXTRACT(DAY FROM u."birthDate") = ${targetDay}
      ${studioFilter}
    ORDER BY u.name ASC
  `);

  return birthdayUsers.map((u) => ({
    id: u.id,
    name: u.name,
    defaultStudioName: u.defaultStudioName ?? null,
    defaultStudioId: u.defaultStudioId ?? null,
  }));
}

export async function getTodayMoodSignals(user: UserContext): Promise<MoodSignalSummary> {
  const todayKey = getJakartaDateKey(new Date());
  const todayDate = dateOnlyFromKey(todayKey);
  const targetStudioId = user.activeStudioId ?? user.defaultStudioId;

  const whereClause: Prisma.AttendanceRecordWhereInput = {
    attendanceDate: todayDate,
  };

  if (user.role !== "SUPER_ADMIN" && targetStudioId) {
    whereClause.OR = [
      { locationStudioId: targetStudioId },
      { ownerStudioId: targetStudioId, locationStudioId: null },
      { user: { placements: { some: { studioId: targetStudioId, status: "ACTIVE" as const } } } },
    ];
  }

  const records = await prisma.attendanceRecord.findMany({
    where: whereClause,
    select: {
      mood: true,
      checkInAt: true,
      status: true,
    },
  });

  const checkedInRecords = records.filter((r) => r.checkInAt !== null || r.status === "WFH");
  const sharedMoods = checkedInRecords.filter((r) => r.mood && r.mood.trim() !== "");

  const moodCounts: Record<string, number> = {};
  for (const r of sharedMoods) {
    if (r.mood) {
      const key = r.mood.toUpperCase();
      moodCounts[key] = (moodCounts[key] || 0) + 1;
    }
  }

  let mostCommonMood: string | null = null;
  let maxCount = 0;
  for (const [key, count] of Object.entries(moodCounts)) {
    if (count > maxCount) {
      maxCount = count;
      mostCommonMood = key;
    }
  }

  return {
    totalCheckedIn: checkedInRecords.length,
    sharedMoodCount: sharedMoods.length,
    mostCommonMood,
  };
}

export async function getTodayEventSignals(user: UserContext): Promise<EventSignal[]> {
  const todayKey = getJakartaDateKey(new Date());
  const todayDate = dateOnlyFromKey(todayKey);
  const targetStudioId = user.activeStudioId ?? user.defaultStudioId;

  const whereClause: Prisma.CalendarEventWhereInput = {
    startDate: { lte: todayDate },
    endDate: { gte: todayDate },
  };

  if (user.role !== "SUPER_ADMIN") {
    whereClause.OR = [
      { studioId: null },
      { studioId: targetStudioId ?? "__none__" },
    ];
  }

  const events = await prisma.calendarEvent.findMany({
    where: whereClause,
    select: {
      id: true,
      title: true,
      type: true,
      startDate: true,
      endDate: true,
      studio: {
        select: { name: true },
      },
    },
    orderBy: { startDate: "asc" },
  });

  return events.map((e) => ({
    id: e.id,
    title: e.title,
    type: e.type,
    startDate: e.startDate,
    endDate: e.endDate,
    studioName: e.studio?.name ?? null,
  }));
}

export async function getTodayInternSignals(user: UserContext): Promise<InternExpiringSignal[]> {
  const todayKey = getJakartaDateKey(new Date());
  const todayDate = dateOnlyFromKey(todayKey);
  const targetStudioId = user.activeStudioId ?? user.defaultStudioId;

  // Window: from today - 3 days (grace period) to today + 7 days (upcoming expiration)
  const pastCutoff = new Date(todayDate);
  pastCutoff.setUTCDate(pastCutoff.getUTCDate() - 3);

  const futureCutoff = new Date(todayDate);
  futureCutoff.setUTCDate(futureCutoff.getUTCDate() + 7);

  const whereClause: Prisma.UserWhereInput = {
    accountStatus: "ACTIVE",
    memberStatus: "INTERN",
    internProfile: {
      endDate: {
        lte: futureCutoff,
      },
    },
  };

  if (user.role === "MEMBER") {
    whereClause.id = user.id;
  } else if (user.role !== "SUPER_ADMIN" && targetStudioId) {
    whereClause.OR = [
      { defaultStudioId: targetStudioId },
      { placements: { some: { studioId: targetStudioId, status: "ACTIVE" as const } } },
    ];
  }

  const interns = await prisma.user.findMany({
    where: whereClause,
    select: {
      id: true,
      name: true,
      email: true,
      defaultStudioId: true,
      defaultStudio: { select: { name: true } },
      internProfile: {
        select: {
          id: true,
          program: true,
          institution: true,
          endDate: true,
          mentor: { select: { name: true } },
        },
      },
    },
    orderBy: {
      internProfile: {
        endDate: "asc",
      },
    },
  });

  return interns
    .filter((u) => u.internProfile !== null)
    .map((u) => {
      const profile = u.internProfile!;
      const end = new Date(profile.endDate);
      const endUTC = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
      const todayUTC = Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth(), todayDate.getUTCDate());
      const daysRemaining = Math.round((endUTC - todayUTC) / (1000 * 60 * 60 * 24));
      const isGracePeriod = daysRemaining < 0 && daysRemaining >= -3;
      const isOverdue = daysRemaining < -3;

      return {
        id: profile.id,
        userId: u.id,
        name: u.name,
        email: u.email,
        program: profile.program,
        institution: profile.institution,
        endDate: profile.endDate,
        daysRemaining,
        isGracePeriod,
        isOverdue,
        defaultStudioName: u.defaultStudio?.name ?? null,
        defaultStudioId: u.defaultStudioId ?? null,
        mentorName: profile.mentor?.name ?? null,
      };
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export async function getDailySignals(user: UserContext): Promise<DailySignals> {
  const [birthdays, moodSummary, events, internExpirations] = await Promise.all([
    getTodayBirthdaySignals(user),
    getTodayMoodSignals(user),
    getTodayEventSignals(user),
    getTodayInternSignals(user),
  ]);

  return {
    birthdays,
    moodSummary,
    events,
    internExpirations,
  };
}

