"use server";

// Action set/reset jadwal personal WFH/WFO (F4 §4 split dari actions.ts).
// fetchScheduleDataAction ada di ./fetch-data.ts

import { requireRole } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { revalidateSchedules } from "@/lib/infra/revalidate";
import { dateOnly, parseDateKey, parseMonthKey } from "@/lib/calendar/calendar";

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

  revalidateSchedules();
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

  revalidateSchedules();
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

  revalidateSchedules();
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

  revalidateSchedules();
}
