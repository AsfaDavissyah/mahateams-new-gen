import { CalendarDays, Home, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireAnyRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

import {
  dateOnly,
  dayLabels,
  formatDateKey,
  formatMonthLabel,
  getCalendarDays,
  parseMonthKey,
  getIndonesianHolidays,
} from "@/lib/calendar";
import { dedupeCalendarEvents, isApiHolidayCoveredByDbEvent } from "@/lib/calendar-events";

export const dynamic = "force-dynamic";

import { ToggleScheduleButton } from "./toggle-schedule-button";
import { ScheduleFilterClient } from "./schedule-filter-client";

async function getScheduleData({
  actor,
  monthKey,
  selectedUserId,
  filterStudioId,
}: {
  actor: Awaited<ReturnType<typeof requireAnyRole>>;
  monthKey: string;
  selectedUserId?: string;
  filterStudioId?: string;
}) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const monthStart = dateOnly(new Date(year, monthIndex, 1));
  const monthEnd = dateOnly(new Date(year, monthIndex + 1, 0));
  const isSuperAdmin = actor.role === "SUPER_ADMIN";
  const scopedUserWhere =
    isSuperAdmin
      ? {
          accountStatus: "ACTIVE" as const,
          role: {
            not: "SUPER_ADMIN" as const,
          },
          ...(filterStudioId && filterStudioId !== "all"
            ? {
                OR: [
                  { defaultStudioId: filterStudioId },
                  { placements: { some: { studioId: filterStudioId, status: "ACTIVE" as const } } }
                ]
              }
            : {})
        }
      : {
          accountStatus: "ACTIVE" as const,
          role: {
            not: "SUPER_ADMIN" as const,
          },
          OR: [
            { defaultStudioId: actor.defaultStudioId ?? "__NO_STUDIO__" },
            { placements: { some: { studioId: actor.defaultStudioId ?? "__NO_STUDIO__", status: "ACTIVE" as const } } }
          ]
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
      defaultStudio: {
        select: {
          name: true,
        },
      },
      placements: {
        where: {
          status: "ACTIVE",
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          studio: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });
  const selectedUser =
    users.find((user) => user.id === selectedUserId) ?? users[0] ?? null;
  const [schedules, wfhCount, calendarEvents, attendanceRecords] = selectedUser
    ? await Promise.all([
        prisma.personalWorkSchedule.findMany({
          where: {
            userId: selectedUser.id,
            workDate: {
              gte: monthStart,
              lte: monthEnd,
            },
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
            workDate: {
              gte: monthStart,
              lte: monthEnd,
            },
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
                    OR: [
                      { studioId: null },
                      { studioId: filterStudioId },
                    ]
                  }
                : {}
              : {
                  OR: [
                    { studioId: null },
                    { studioId: actor.defaultStudioId ?? "__none__" },
                  ],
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
            attendanceDate: {
              gte: monthStart,
              lte: monthEnd,
            },
          },
          select: {
            attendanceDate: true,
            status: true,
            workMode: true,
          },
        }),
      ])
    : [[], 0, [], []];

  let targetStudioId = (filterStudioId && filterStudioId !== "all" ? filterStudioId : null) ?? selectedUser?.defaultStudioId;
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

  return {
    users,
    selectedUser,
    schedules,
    wfhCount,
    calendarEvents,
    attendanceRecords,
    offDaysOfWeek,
    optionalDaysOfWeek,
  };
}

export default async function WorkSchedulesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; userId?: string; studioId?: string }>;
}) {
  const [currentUser, params] = await Promise.all([
    requireAnyRole(["SUPER_ADMIN", "ADMIN"]),
    searchParams,
  ]);
  const month = parseMonthKey(params.month);
  const { leadingBlankDays, days } = getCalendarDays(
    month.year,
    month.monthIndex
  );
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";

  const studios = await prisma.studio.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const filterStudioId = isSuperAdmin
    ? params.studioId || (studios[0]?.id ?? "")
    : currentUser.defaultStudioId ?? "__none__";

  const [data, apiHolidays] = await Promise.all([
    getScheduleData({
      actor: currentUser,
      monthKey: month.monthKey,
      selectedUserId: params.userId,
      filterStudioId,
    }),
    getIndonesianHolidays(month.year),
  ]);

  const mappedApiHolidays = apiHolidays
    .filter((h) => {
      const [hY, hM] = h.dateKey.split("-").map(Number);
      return hY === month.year && hM === (month.monthIndex + 1);
    })
    .map((h) => {
      const dateVal = new Date(`${h.dateKey}T00:00:00.000Z`);
      return {
        type: h.isCutiBersama ? "COMPANY_LEAVE" : "NATIONAL_HOLIDAY",
        title: h.label,
        startDate: dateVal,
        endDate: dateVal,
      };
    });

  const filteredApiHolidays = mappedApiHolidays.filter(
    (hEv) => !isApiHolidayCoveredByDbEvent(hEv, data.calendarEvents)
  );

  const allCalendarEvents = dedupeCalendarEvents([...data.calendarEvents, ...filteredApiHolidays]);

  const canManage = currentUser.role === "SUPER_ADMIN";
  const scheduleByDate = new Map(
    data.schedules.map((schedule) => [
      formatDateKey(schedule.workDate),
      schedule,
    ])
  );

  const attendanceMap = new Map<string, { status: string; workMode: string }>();
  for (const att of data.attendanceRecords) {
    const key = att.attendanceDate.toISOString().split("T")[0];
    attendanceMap.set(key, { status: att.status, workMode: att.workMode });
  }

  const todayKey = formatDateKey(dateOnly());
  const wfoCount = Math.max(0, days.length - data.wfhCount);

  // Build holiday map: dateKey → list of events
  const holidayMap = new Map<string, { title: string; type: string }[]>();
  const EVENT_COLORS: Record<string, string> = {
    NATIONAL_HOLIDAY: "bg-red-100 text-red-700",
    COMPANY_LEAVE: "bg-orange-100 text-orange-700",
    REGULAR_OFF_DAY: "bg-zinc-200 text-zinc-600",
    REPLACEMENT_WORKDAY: "bg-emerald-100 text-emerald-700",
    STUDIO_EVENT: "bg-blue-100 text-blue-700",
  };
  for (const ev of allCalendarEvents) {
    const start = ev.startDate.getTime();
    const end = ev.endDate.getTime();
    for (const day of days) {
      const [y, m, d] = day.dateKey.split("-").map(Number);
      const dayTs = Date.UTC(y, m - 1, d);
      if (dayTs >= start && dayTs <= end) {
        const existing = holidayMap.get(day.dateKey) ?? [];
        existing.push({ title: ev.title, type: ev.type });
        holidayMap.set(day.dateKey, existing);
      }
    }
  }

  return (
    <DashboardShell
      user={currentUser}
      currentPath="/schedules"
      badge={canManage ? "Monthly Schedule" : "View Only"}
      title="WFO/WFH Schedule"
      description={
        canManage
          ? "The default schedule is WFO. Super Admins can set specific dates to WFH for each member."
          : `Admins can only view schedules of active users in their assigned studio.`
      }
    >
      <div className="space-y-6">
        {isSuperAdmin && (
          <div className="flex border-b border-zinc-200 dark:border-zinc-800">
            {studios.map((s) => (
              <Link
                key={s.id}
                href={`?studioId=${s.id}&month=${month.monthKey}`}
                className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${
                  filterStudioId === s.id
                    ? "border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {s.name}
              </Link>
            ))}
            <Link
              href={`?studioId=all&month=${month.monthKey}`}
              className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${
                filterStudioId === "all"
                  ? "border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              All
            </Link>
          </div>
        )}
        <section className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <UsersRound className="size-4 text-emerald-700" />
              Visible Users
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-emerald-700 dark:text-emerald-400">
              {data.users.length.toLocaleString("en-US")}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <CalendarDays className="size-4 text-zinc-700" />
              Required WFO
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-zinc-800 dark:text-zinc-100">
              {wfoCount.toLocaleString("en-US")}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Home className="size-4 text-blue-700" />
              WFH This Month
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-blue-700 dark:text-blue-400">
              {data.wfhCount.toLocaleString("en-US")}
            </p>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Calendar Filter</CardTitle>
          <CardDescription>
            Select a month and user to view their personal work calendar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScheduleFilterClient
            users={data.users}
            initialUserId={data.selectedUser?.id ?? ""}
            initialMonth={month.monthKey}
            studioId={filterStudioId}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{formatMonthLabel(month.year, month.monthIndex)}</CardTitle>
          <CardDescription>
            {data.selectedUser
              ? `${data.selectedUser.name} - ${data.selectedUser.defaultStudio?.name ?? "No default studio"}${
                  data.selectedUser.placements[0]?.studio.name
                    ? `, placement ${data.selectedUser.placements[0].studio.name}`
                    : ""
                }`
              : "No active users to display."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 overflow-hidden rounded-md border border-zinc-200 dark:border-zinc-800 bg-card">
            {dayLabels.map((label, idx) => {
              const jsDayOfWeek = (idx + 1) % 7;
              const isOffColumn = data.offDaysOfWeek.includes(jsDayOfWeek);
              const isOptionalColumn = data.optionalDaysOfWeek.includes(jsDayOfWeek);
              return (
                <div
                  key={label}
                  className={`border-b border-zinc-200 dark:border-zinc-800 px-2 py-2 text-center text-xs font-semibold ${
                    isOffColumn
                      ? "bg-zinc-100/90 text-zinc-400 dark:bg-zinc-900/90 dark:text-zinc-500"
                      : isOptionalColumn
                      ? "bg-sky-50/70 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                      : "bg-zinc-50 text-zinc-700 dark:bg-zinc-900/50 dark:text-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>{label}</span>
                    {isOptionalColumn && (
                      <span className="text-[9px] font-medium text-sky-600 dark:text-sky-400">(Opt)</span>
                    )}
                  </div>
                </div>
              );
            })}
            {Array.from({ length: leadingBlankDays }, (_, index) => (
              <div
                key={`blank-${index}`}
                className="min-h-32 border-b border-r border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30"
              />
            ))}
            {days.map((day) => {
              const schedule = scheduleByDate.get(day.dateKey);
              const attendance = attendanceMap.get(day.dateKey);
              const isWfh = schedule?.workMode === "WFH";
              const isToday = day.dateKey === todayKey;
              const isPastDay = day.dateKey < todayKey;

              const dayOfWeek = day.date.getDay();
              const offDays = data.offDaysOfWeek;
              const optionalDays = data.optionalDaysOfWeek;
              const isStudioOffDay = offDays.includes(dayOfWeek);
              const isOptionalDay = optionalDays.includes(dayOfWeek);

              const dayHolidays = holidayMap.get(day.dateKey) ?? [];
              const hasHoliday = dayHolidays.some(h => 
                h.type === "NATIONAL_HOLIDAY" || 
                h.type === "COMPANY_LEAVE" || 
                h.type === "REGULAR_OFF_DAY"
              );
              const hasReplacement = dayHolidays.some(h => h.type === "REPLACEMENT_WORKDAY");
              const isRealHoliday = hasHoliday && !hasReplacement;
              const isDisabledLook = isStudioOffDay || isRealHoliday || isOptionalDay;

              const isAttended = Boolean(
                attendance &&
                (attendance.status === "PRESENT" ||
                  attendance.status === "ON_TIME" ||
                  attendance.status === "LATE")
              );

              return (
                <div
                  key={day.dateKey}
                  className={`min-h-32 border-b border-r border-zinc-100 dark:border-zinc-800 p-2 flex flex-col justify-between transition-colors ${
                    isRealHoliday || isStudioOffDay
                      ? "bg-zinc-100/75 dark:bg-zinc-900/75 opacity-90"
                      : isOptionalDay
                      ? "bg-sky-50/25 dark:bg-sky-950/20 opacity-95"
                      : "bg-transparent"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={
                          isToday
                            ? "flex size-7 items-center justify-center rounded-full bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 shadow-xs"
                            : isDisabledLook && !isAttended
                            ? isOptionalDay
                              ? "text-sm font-semibold text-sky-800/60 dark:text-sky-300/60 select-none"
                              : "text-sm font-semibold text-zinc-400 dark:text-zinc-600 select-none"
                            : "text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                        }
                      >
                        {day.dayNumber}
                      </span>
                      {isRealHoliday && !isAttended ? (
                        <Badge
                          variant="secondary"
                          className="bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900 font-semibold"
                        >
                          Holiday
                        </Badge>
                      ) : attendance ? (
                        attendance.status === "PRESENT" || attendance.status === "ON_TIME" ? (
                          <Badge variant="secondary" className="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900 font-semibold">
                            ON TIME
                          </Badge>
                        ) : attendance.status === "LATE" ? (
                          <Badge variant="secondary" className="bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900 font-semibold">
                            LATE
                          </Badge>
                        ) : attendance.status === "ALPHA" ? (
                          <Badge variant="secondary" className="bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900 font-semibold">
                            ALPHA
                          </Badge>
                        ) : attendance.status === "SICK" ? (
                          <Badge variant="secondary" className="bg-violet-100 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-900 font-semibold">
                            SICK
                          </Badge>
                        ) : attendance.status === "PERMISSION" ? (
                          <Badge variant="secondary" className="bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900 font-semibold">
                            PERMISSION
                          </Badge>
                        ) : attendance.status === "LEAVE" ? (
                          <Badge variant="secondary" className="bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900 font-semibold">
                            LEAVE
                          </Badge>
                        ) : attendance.status === "DISPENSATION" ? (
                          <Badge variant="secondary" className="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900 font-semibold">
                            DISPENSATION
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900 font-semibold">
                            {attendance.status}
                          </Badge>
                        )
                      ) : isWfh ? (
                        <Badge
                          variant="secondary"
                          className="bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900"
                        >
                          WFH
                        </Badge>
                      ) : null}
                    </div>

                    {/* ── Calendar Event badges only ── */}
                    {dayHolidays.length > 0 && (
                      <div className="mt-2 flex flex-col gap-1">
                        {dayHolidays.map((ev, i) => (
                          <div
                            key={i}
                            className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${
                              EVENT_COLORS[ev.type] ?? "bg-zinc-100 text-zinc-600"
                            }`}
                            title={ev.title}
                          >
                            {ev.title}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isRealHoliday && !isStudioOffDay && !isPastDay && canManage && data.selectedUser ? (
                    <div className="mt-3">
                      <ToggleScheduleButton
                        userId={data.selectedUser.id}
                        workDate={day.dateKey}
                        isWfh={isWfh}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
      </div>
    </DashboardShell>
  );
}
