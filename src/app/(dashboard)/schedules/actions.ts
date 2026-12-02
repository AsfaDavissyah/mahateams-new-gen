"use server";

import { revalidatePath } from "next/cache";
import { requireAnyRole, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  dateOnly,
  formatDateKey,
  parseDateKey,
  parseMonthKey,
  getIndonesianHolidays,
} from "@/lib/calendar";
import { dedupeCalendarEvents, isApiHolidayCoveredByDbEvent } from "@/lib/calendar-events";

export type ScheduleUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  memberStatus: string | null;
  defaultStudioId: string | null;
  defaultStudio: { name: string } | null;
  placements: Array<{
    studio: { name: string };
  }>;
};

export type ScheduleItem = {
  workDate: Date | string;
  workMode: string;
  note: string | null;
};

export type CalendarEventItem = {
  id: string;
  title: string;
  type: string;
  startDate: Date | string;
  endDate: Date | string;
};

export type AttendanceItem = {
  attendanceDate: Date | string;
  status: string;
  workMode: string;
};

export type ScheduleDataResponse = {
  users: ScheduleUser[];
  selectedUser: ScheduleUser | null;
  schedules: ScheduleItem[];
  wfhCount: number;
  calendarEvents: CalendarEventItem[];
  attendanceRecords: AttendanceItem[];
  offDaysOfWeek: number[];
  optionalDaysOfWeek: number[];
  monthLabel: string;
};

export async function fetchScheduleDataAction({
  monthKey,
  selectedUserId,
  filterStudioId,
}: {
  monthKey: string;
  selectedUserId?: string;
  filterStudioId?: string;
}): Promise<ScheduleDataResponse> {
  const actor = await requireAnyRole(["SUPER_ADMIN", "ADMIN"]);
  const { year, monthIndex } = parseMonthKey(monthKey);
  const monthStart = dateOnly(new Date(year, monthIndex, 1));
  const monthEnd = dateOnly(new Date(year, monthIndex + 1, 0));
  const isSuperAdmin = actor.role === "SUPER_ADMIN";

  const scopedUserWhere = isSuperAdmin
    ? {
        accountStatus: "ACTIVE" as const,
        role: { not: "SUPER_ADMIN" as const },
        ...(filterStudioId && filterStudioId !== "all"
          ? {
              OR: [
                { defaultStudioId: filterStudioId },
                { placements: { some: { studioId: filterStudioId, status: "ACTIVE" as const } } },
              ],
            }
          : {}),
      }
    : {
        accountStatus: "ACTIVE" as const,
        role: { not: "SUPER_ADMIN" as const },
        OR: [
          { defaultStudioId: actor.defaultStudioId ?? "__NO_STUDIO__" },
          { placements: { some: { studioId: actor.defaultStudioId ?? "__NO_STUDIO__", status: "ACTIVE" as const } } },
        ],
      };

  const users = await prisma.user.findMany({
    where: scopedUserWhere,
    orderBy: [{ defaultStudioId: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      memberStatus: true,
      defaultStudioId: true,
      defaultStudio: { select: { name: true } },
      placements: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { studio: { select: { name: true } } },
      },
    },
  });

  const selectedUser = users.find((user) => user.id === selectedUserId) ?? users[0] ?? null;

  const [schedules, wfhCount, dbEvents, attendanceRecords, apiHolidays] = selectedUser
    ? await Promise.all([
        prisma.personalWorkSchedule.findMany({
          where: {
            userId: selectedUser.id,
            workDate: { gte: monthStart, lte: monthEnd },
          },
          select: {
            workDate: true,
            workMode: true,
            note: true,
          },
        }),
        prisma.personalWorkSchedule.count({
          where: {
            userId: selectedUser.id,
            workDate: { gte: monthStart, lte: monthEnd },
            workMode: "WFH",
          },
        }),
        prisma.calendarEvent.findMany({
          where: {
            startDate: { lte: monthEnd },
            endDate: { gte: monthStart },
            ...(isSuperAdmin
              ? filterStudioId && filterStudioId !== "all"
                ? {
                    OR: [{ studioId: null }, { studioId: filterStudioId }],
                  }
                : {}
              : {
                  OR: [{ studioId: null }, { studioId: actor.defaultStudioId ?? "__none__" }],
                }),
          },
          select: {
            id: true,
            title: true,
            type: true,
            startDate: true,
            endDate: true,
          },
        }),
        prisma.attendanceRecord.findMany({
          where: {
            userId: selectedUser.id,
            attendanceDate: { gte: monthStart, lte: monthEnd },
          },
          select: {
            attendanceDate: true,
            status: true,
            workMode: true,
          },
        }),
        getIndonesianHolidays(year),
      ])
    : [[], 0, [], [], []];

  // Map API holidays
  const mappedApiHolidays = (apiHolidays ?? [])
    .filter((h) => {
      const [hY, hM] = h.dateKey.split("-").map(Number);
      return hY === year && hM === monthIndex + 1;
    })
    .map((h) => {
      const dateVal = new Date(`${h.dateKey}T00:00:00.000Z`);
      return {
        id: `holiday-${h.dateKey}`,
        type: h.isCutiBersama ? "COMPANY_LEAVE" : "NATIONAL_HOLIDAY",
        title: h.label,
        startDate: dateVal,
        endDate: dateVal,
      };
    });

  const filteredApiHolidays = mappedApiHolidays.filter(
    (hEv) => !isApiHolidayCoveredByDbEvent(hEv, dbEvents)
  );

  const calendarEvents = dedupeCalendarEvents([...dbEvents, ...filteredApiHolidays]);

  // Determine studio rules
  let targetStudioId =
    (filterStudioId && filterStudioId !== "all" ? filterStudioId : null) ??
    selectedUser?.defaultStudioId;
  if (!targetStudioId && !isSuperAdmin) {
    targetStudioId = actor.defaultStudioId ?? null;
  }
  if (!targetStudioId) {
    const firstStudio = await prisma.studio.findFirst({
      where: { isActive: true },
      select: { id: true },
      orderBy: { name: "asc" },
    });
    targetStudioId = firstStudio?.id ?? null;
  }

  let offDaysOfWeek: number[] = [];
  let optionalDaysOfWeek: number[] = [];
  if (targetStudioId) {
    const weeklyRules = await prisma.weeklyWorkRule.findMany({
      where: { studioId: targetStudioId },
      select: { dayOfWeek: true, isWorkday: true, isOptional: true },
    });
    if (weeklyRules.length > 0) {
      offDaysOfWeek = weeklyRules
        .filter((r) => !r.isWorkday)
        .map((r) => (r.dayOfWeek === 7 ? 0 : r.dayOfWeek));
      optionalDaysOfWeek = weeklyRules
        .filter((r) => r.isWorkday && r.isOptional)
        .map((r) => (r.dayOfWeek === 7 ? 0 : r.dayOfWeek));
    }
  }

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthStart);

  return {
    users,
    selectedUser,
    schedules,
    wfhCount,
    calendarEvents,
    attendanceRecords,
    offDaysOfWeek,
    optionalDaysOfWeek,
    monthLabel,
  };
}

export async function setWfhScheduleAction(userId: string, workDateKey: string) {
  const actor = await requireRole("SUPER_ADMIN");

  if (!userId || !workDateKey.match(/^\d{4}-\d{2}-\d{2}$/)) {
    throw new Error("Data jadwal tidak lengkap.");
  }

  const targetUser = await prisma.user.findFirst({
    where: {
      id: userId,
      accountStatus: "ACTIVE",
      role: { not: "SUPER_ADMIN" },
    },
    select: {
      id: true,
      defaultStudioId: true,
      placements: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { studioId: true },
      },
    },
  });

  if (!targetUser) {
    throw new Error("User tidak ditemukan atau tidak aktif.");
  }

  if (actor.defaultStudioId) {
    const isMemberInStudio =
      targetUser.defaultStudioId === actor.defaultStudioId ||
      targetUser.placements.some((p) => p.studioId === actor.defaultStudioId);
    if (!isMemberInStudio) {
      throw new Error("Anda hanya diperbolehkan mengatur jadwal untuk anggota studio Anda sendiri.");
    }
  }

  const workDate = parseDateKey(workDateKey);
  const studioId = targetUser.placements[0]?.studioId ?? targetUser.defaultStudioId;

  await prisma.$transaction([
    prisma.personalWorkSchedule.upsert({
      where: {
        userId_workDate: {
          userId,
          workDate,
        },
      },
      update: {
        workMode: "WFH",
        studioId,
        note: "WFH set by Super Admin",
        createdById: actor.id,
      },
      create: {
        userId,
        workDate,
        workMode: "WFH",
        studioId,
        note: "WFH set by Super Admin",
        createdById: actor.id,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: actor.id,
        entity: "PersonalWorkSchedule",
        entityId: userId,
        action: "WORK_SCHEDULE_SET_WFH",
        metadata: { userId, workDate: workDateKey },
      },
    }),
  ]);

  revalidatePath("/schedules");
}

export async function resetWfoScheduleAction(userId: string, workDateKey: string) {
  const actor = await requireRole("SUPER_ADMIN");

  const targetUser = await prisma.user.findFirst({
    where: {
      id: userId,
      accountStatus: "ACTIVE",
      role: { not: "SUPER_ADMIN" },
    },
    select: {
      id: true,
      defaultStudioId: true,
      placements: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { studioId: true },
      },
    },
  });

  if (!targetUser) {
    throw new Error("User tidak ditemukan atau tidak aktif.");
  }

  if (actor.defaultStudioId) {
    const isMemberInStudio =
      targetUser.defaultStudioId === actor.defaultStudioId ||
      targetUser.placements.some((p) => p.studioId === actor.defaultStudioId);
    if (!isMemberInStudio) {
      throw new Error("Anda hanya diperbolehkan mengatur jadwal untuk anggota studio Anda sendiri.");
    }
  }

  const workDate = parseDateKey(workDateKey);

  await prisma.$transaction([
    prisma.personalWorkSchedule.deleteMany({
      where: {
        userId,
        workDate,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: actor.id,
        entity: "PersonalWorkSchedule",
        entityId: userId,
        action: "WORK_SCHEDULE_RESET_WFO",
        metadata: { userId, workDate: workDateKey },
      },
    }),
  ]);

  revalidatePath("/schedules");
}

export async function batchSetScheduleAction({
  userId,
  dateKeys,
  mode,
}: {
  userId: string;
  dateKeys: string[];
  mode: "WFH" | "WFO";
}) {
  const actor = await requireRole("SUPER_ADMIN");

  if (!userId || !dateKeys || dateKeys.length === 0) {
    throw new Error("Data batch jadwal tidak valid.");
  }

  const targetUser = await prisma.user.findFirst({
    where: {
      id: userId,
      accountStatus: "ACTIVE",
      role: { not: "SUPER_ADMIN" },
    },
    select: {
      id: true,
      defaultStudioId: true,
      placements: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { studioId: true },
      },
    },
  });

  if (!targetUser) {
    throw new Error("User tidak ditemukan.");
  }

  const studioId = targetUser.placements[0]?.studioId ?? targetUser.defaultStudioId;
  const dates = dateKeys.map((dk) => parseDateKey(dk));

  if (mode === "WFO") {
    await prisma.$transaction([
      prisma.personalWorkSchedule.deleteMany({
        where: {
          userId,
          workDate: { in: dates },
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "PersonalWorkSchedule",
          entityId: userId,
          action: "WORK_SCHEDULE_BATCH_WFO",
          metadata: { userId, count: dateKeys.length },
        },
      }),
    ]);
  } else {
    // Mode WFH
    await prisma.$transaction([
      ...dates.map((workDate) =>
        prisma.personalWorkSchedule.upsert({
          where: { userId_workDate: { userId, workDate } },
          update: { workMode: "WFH", studioId, note: "Batch WFH", createdById: actor.id },
          create: { userId, workDate, workMode: "WFH", studioId, note: "Batch WFH", createdById: actor.id },
        })
      ),
      prisma.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "PersonalWorkSchedule",
          entityId: userId,
          action: "WORK_SCHEDULE_BATCH_WFH",
          metadata: { userId, count: dateKeys.length },
        },
      }),
    ]);
  }

  revalidatePath("/schedules");
}

export async function resetMonthScheduleAction({
  userId,
  monthKey,
}: {
  userId: string;
  monthKey: string;
}) {
  const actor = await requireRole("SUPER_ADMIN");
  const { year, monthIndex } = parseMonthKey(monthKey);
  const monthStart = dateOnly(new Date(year, monthIndex, 1));
  const monthEnd = dateOnly(new Date(year, monthIndex + 1, 0));

  await prisma.$transaction([
    prisma.personalWorkSchedule.deleteMany({
      where: {
        userId,
        workDate: { gte: monthStart, lte: monthEnd },
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: actor.id,
        entity: "PersonalWorkSchedule",
        entityId: userId,
        action: "WORK_SCHEDULE_RESET_MONTH",
        metadata: { userId, monthKey },
      },
    }),
  ]);

  revalidatePath("/schedules");
}
