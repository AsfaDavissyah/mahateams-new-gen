import { requireUser } from "@/lib/auth";
import { getStudiosForScope } from "@/data/studios";
import { getCalendarEvents } from "@/data/calendar";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarGridClient } from "./calendar-grid-client";
import { getJakartaDateKey } from "@/lib/attendance-time";
import {
  formatMonthLabel,
  getCalendarDays,
  getIndonesianHolidays,
  parseMonthKey,
} from "@/lib/calendar";
import { dedupeCalendarEvents, isApiHolidayCoveredByDbEvent } from "@/lib/calendar-events";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

function prevMonthKey(year: number, monthIndex: number) {
  const d = new Date(Date.UTC(year, monthIndex - 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function nextMonthKey(year: number, monthIndex: number) {
  const d = new Date(Date.UTC(year, monthIndex + 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; studioId?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  if (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") redirect("/member");

  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const isGlobalSuperAdmin = user.role === "SUPER_ADMIN";

  const { year, monthIndex } = parseMonthKey(params.month);
  const month = monthIndex + 1;
  const startDate = new Date(Date.UTC(year, monthIndex, 1));
  const endDate = new Date(Date.UTC(year, monthIndex + 1, 0));

  const studios = await getStudiosForScope(isGlobalSuperAdmin, user.defaultStudioId);

  const defaultStudio = studios.find((s) => s.name.toLowerCase().includes("kipa")) || studios[0];
  const filterStudioId = isGlobalSuperAdmin
    ? params.studioId || (defaultStudio?.id ?? "")
    : user.defaultStudioId ?? "__none__";

  const [events, apiHolidays] = await Promise.all([
    getCalendarEvents({
      startDate,
      endDate,
      isSuperAdmin: isGlobalSuperAdmin,
      filterStudioId,
      defaultStudioId: user.defaultStudioId,
    }),
    getIndonesianHolidays(year),
  ]);

  // Convert IndonesianHoliday to calendar event format
  const mappedApiHolidays = apiHolidays
    .filter((h) => {
      const [hY, hM] = h.dateKey.split("-").map(Number);
      return hY === year && hM === month;
    })
    .map((h, idx) => {
      const dateVal = new Date(`${h.dateKey}T00:00:00.000Z`);
      return {
        id: `api-holiday-${idx}-${h.dateKey}`,
        type: h.isCutiBersama ? ("COMPANY_LEAVE" as const) : ("NATIONAL_HOLIDAY" as const),
        title: h.label,
        startDate: dateVal,
        endDate: dateVal,
        studioId: null,
        studio: null,
      };
    });

  const filteredApiHolidays = mappedApiHolidays.filter(
    (hEv) => !isApiHolidayCoveredByDbEvent(hEv, events)
  );
  const allEvents = dedupeCalendarEvents([...events, ...filteredApiHolidays]);

  // Build day→events map
  const { leadingBlankDays: firstDay, days: monthDays } = getCalendarDays(year, monthIndex);
  const totalDays = monthDays.length;

  const dayEvents: Record<number, typeof allEvents> = {};
  for (const ev of allEvents) {
    const evStart = ev.startDate.getTime();
    const evEnd = ev.endDate.getTime();
    for (let day = 1; day <= totalDays; day++) {
      const dayDate = Date.UTC(year, monthIndex, day);
      if (dayDate >= evStart && dayDate <= evEnd) {
        if (!dayEvents[day]) dayEvents[day] = [];
        dayEvents[day].push(ev);
      }
    }
  }

  const todayDateKey = getJakartaDateKey();
  const todayMonthKey = todayDateKey.slice(0, 7);
  const todayDay = Number(todayDateKey.slice(8, 10));

  return (
    <>
      <PageHeader badge="Calendar" title="Studio Calendar" description="View and manage national holidays, joint leaves, replacement workdays, and studio events." />
      <div className="w-full space-y-6">
        {isSuperAdmin && studios.length > 0 && (
          <div className="flex border-b border-zinc-200 dark:border-zinc-800">
            {studios.map((s) => (
              <Link
                key={s.id}
                href={`?studioId=${s.id}&month=${params.month || ""}`}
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
              href={`?studioId=all&month=${params.month || ""}`}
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

        <CalendarGridClient
          year={year}
          month={month}
          firstDay={firstDay}
          totalDays={totalDays}
          todayMonthKey={todayMonthKey}
          todayDay={todayDay}
          dayEvents={dayEvents}
          studios={studios}
          isSuperAdmin={isSuperAdmin}
          activeStudioId={filterStudioId}
          prevMonthKey={prevMonthKey(year, monthIndex)}
          nextMonthKey={nextMonthKey(year, monthIndex)}
          monthLabel={formatMonthLabel(year, monthIndex)}
        />
      </div>
    </>
  );
}
