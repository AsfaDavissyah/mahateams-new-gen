"use client";

import { useState, useTransition } from "react";
import { CalendarDays } from "lucide-react";
import { SectionCard } from "@/components/shared/card/section-card";
import { syncHolidaysAction } from "./actions";
import type { CalendarEvent, Studio } from "./_components/calendar-types";
import { CalendarToolbar } from "./_components/calendar-toolbar";
import { CalendarMonthGrid } from "./_components/calendar-month-grid";
import { CalendarSwapDialog } from "./_components/calendar-swap-dialog";

type Props = {
  year: number;
  month: number;
  firstDay: number;
  totalDays: number;
  todayMonthKey: string;
  todayDay: number;
  dayEvents: Record<number, CalendarEvent[]>;
  studios: Studio[];
  isSuperAdmin: boolean;
  activeStudioId?: string;
  prevMonthKey: string;
  nextMonthKey: string;
  monthLabel: string;
};

export function CalendarGridClient({
  year,
  month,
  firstDay,
  totalDays,
  todayMonthKey,
  todayDay,
  dayEvents,
  studios,
  isSuperAdmin,
  activeStudioId,
  prevMonthKey,
  nextMonthKey,
  monthLabel,
}: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [clickedDateStr, setClickedDateStr] = useState("");
  const [initialHolidayName, setInitialHolidayName] = useState("");
  const [activeSwaps, setActiveSwaps] = useState<CalendarEvent[]>([]);
  const [swapRevision, setSwapRevision] = useState(0);
  const [isSyncPending, startSyncTransition] = useTransition();

  const monthStr = String(month).padStart(2, "0");

  const handleSyncHolidays = () => {
    if (!confirm(`Are you sure you want to sync national holidays for year ${year}?`)) return;
    startSyncTransition(async () => {
      try {
        const res = await syncHolidaysAction(year);
        alert(`Sync successful! ${res.createdCount} new national holidays added.`);
        window.location.reload();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "An error occurred while syncing.");
      }
    });
  };

  function handleDayClick(dayNumber: number) {
    if (!isSuperAdmin) return;

    const dateStr = `${year}-${monthStr}-${String(dayNumber).padStart(2, "0")}`;
    const cellEvents = dayEvents[dayNumber] ?? [];
    const holidayEvent = cellEvents.find(
      (ev) => ev.type === "NATIONAL_HOLIDAY" || ev.type === "COMPANY_LEAVE",
    );

    setActiveSwaps(cellEvents.filter((ev) => !ev.id.startsWith("api-holiday-")));
    setClickedDateStr(dateStr);
    setInitialHolidayName(holidayEvent ? holidayEvent.title : "");
    setSwapRevision((r) => r + 1);
    setDialogOpen(true);
  }

  const totalEventsCount = Object.values(dayEvents).reduce((acc, curr) => acc + curr.length, 0);

  return (
    <>
      <SectionCard
        title={monthLabel}
        description={`${totalEventsCount} events this month`}
        icon={CalendarDays}
        action={
          <CalendarToolbar
            year={year}
            month={month}
            isSuperAdmin={isSuperAdmin}
            isSyncPending={isSyncPending}
            activeStudioId={activeStudioId}
            prevMonthKey={prevMonthKey}
            nextMonthKey={nextMonthKey}
            onSyncHolidays={handleSyncHolidays}
          />
        }
      >
        <CalendarMonthGrid
          year={year}
          month={month}
          firstDay={firstDay}
          totalDays={totalDays}
          todayMonthKey={todayMonthKey}
          todayDay={todayDay}
          dayEvents={dayEvents}
          isSuperAdmin={isSuperAdmin}
          onDayClick={handleDayClick}
        />
      </SectionCard>

      {isSuperAdmin && (
        <CalendarSwapDialog
          key={`${clickedDateStr}-${swapRevision}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          studios={studios}
          initialStudioId={activeStudioId || ""}
          initialDateStr={clickedDateStr}
          initialHolidayName={initialHolidayName}
          activeSwaps={activeSwaps}
        />
      )}
    </>
  );
}
