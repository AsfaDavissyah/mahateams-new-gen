"use client";

import { useMemo, useState, useTransition } from "react";
import { dateOnly, formatDateKey, getCalendarDays, parseMonthKey } from "@/lib/calendar/calendar";
import { cn } from "@/lib/infra/utils";
import {
  batchSetScheduleAction,
  fetchScheduleDataAction,
  resetMonthScheduleAction,
  resetWfoScheduleAction,
  setWfhScheduleAction,
} from "./actions";
import type { ScheduleDataResponse } from "./_components/schedule-types";
import { ScheduleKpiStrip } from "./_components/schedule-kpi-strip";
import { ScheduleToolbar } from "./_components/schedule-toolbar";
import { ScheduleGrid } from "./_components/schedule-grid";

function getDateKey(date: Date | string) {
  return typeof date === "string" ? date.slice(0, 10) : formatDateKey(date);
}

export function SchedulesClient({
  initialData,
  initialMonthKey,
  initialStudioId,
  isSuperAdmin,
  studios,
}: {
  initialData: ScheduleDataResponse;
  initialMonthKey: string;
  initialStudioId: string;
  isSuperAdmin: boolean;
  studios: Array<{ id: string; name: string }>;
}) {
  const [isPending, startTransition] = useTransition();
  const [selectedMonthKey, setSelectedMonthKey] = useState(initialMonthKey);
  const [selectedStudioId, setSelectedStudioId] = useState(initialStudioId);
  const [selectedUserId, setSelectedUserId] = useState<string>(
    initialData.selectedUser?.id ?? initialData.users[0]?.id ?? ""
  );
  const [cache, setCache] = useState<Record<string, ScheduleDataResponse>>({
    [`${initialMonthKey}-${initialStudioId}-${initialData.selectedUser?.id ?? ""}`]: initialData,
  });

  const cacheKey = `${selectedMonthKey}-${selectedStudioId}-${selectedUserId}`;
  const currentData = cache[cacheKey] ?? initialData;
  const { year: currentYear, monthIndex: currentMonthIndex } = parseMonthKey(selectedMonthKey);

  const { leadingBlankDays, days } = useMemo(
    () => getCalendarDays(currentYear, currentMonthIndex),
    [currentYear, currentMonthIndex]
  );

  const prevMonthDays = useMemo(() => {
    const daysInPrevMonth = new Date(currentYear, currentMonthIndex, 0).getDate();
    return Array.from({ length: leadingBlankDays }, (_, i) => daysInPrevMonth - (leadingBlankDays - 1 - i));
  }, [currentYear, currentMonthIndex, leadingBlankDays]);

  const nextMonthDays = useMemo(() => {
    const remainder = (leadingBlankDays + days.length) % 7;
    const count = remainder === 0 ? 0 : 7 - remainder;
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [leadingBlankDays, days.length]);

  const prevMonthKey = useMemo(() => {
    const prev = new Date(Date.UTC(currentYear, currentMonthIndex - 1, 1));
    return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentYear, currentMonthIndex]);

  const nextMonthKey = useMemo(() => {
    const next = new Date(Date.UTC(currentYear, currentMonthIndex + 1, 1));
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  }, [currentYear, currentMonthIndex]);

  const loadData = (mKey: string, sId: string, uId: string) => {
    const key = `${mKey}-${sId}-${uId}`;
    if (cache[key]) {
      setSelectedMonthKey(mKey);
      setSelectedStudioId(sId);
      setSelectedUserId(uId || cache[key].selectedUser?.id || "");
      return;
    }
    startTransition(async () => {
      try {
        const res = await fetchScheduleDataAction({ monthKey: mKey, filterStudioId: sId, selectedUserId: uId });
        const resolvedUserId = res.selectedUser?.id ?? uId;
        setCache((prev) => ({ ...prev, [key]: res, [`${mKey}-${sId}-${resolvedUserId}`]: res }));
        setSelectedMonthKey(mKey);
        setSelectedStudioId(sId);
        setSelectedUserId(resolvedUserId);
      } catch (err) {
        console.error("Failed to fetch schedule data:", err);
      }
    });
  };

  const scheduleByDate = useMemo(() => {
    const map = new Map<string, { workDate: Date | string; workMode: string; note: string | null }>();
    for (const s of currentData.schedules) map.set(getDateKey(s.workDate), s);
    return map;
  }, [currentData.schedules]);

  const attendanceMap = useMemo(() => {
    const map = new Map<string, { status: string; workMode: string }>();
    for (const a of currentData.attendanceRecords) {
      map.set(getDateKey(a.attendanceDate), { status: a.status, workMode: a.workMode });
    }
    return map;
  }, [currentData.attendanceRecords]);

  const holidayMap = useMemo(() => {
    const map = new Map<string, { title: string; type: string }[]>();
    for (const ev of currentData.calendarEvents) {
      const start = new Date(ev.startDate).getTime();
      const end = new Date(ev.endDate).getTime();
      for (const day of days) {
        const [y, m, d] = day.dateKey.split("-").map(Number);
        const dayTs = Date.UTC(y, m - 1, d);
        if (dayTs >= start && dayTs <= end) {
          const list = map.get(day.dateKey) ?? [];
          list.push({ title: ev.title, type: ev.type });
          map.set(day.dateKey, list);
        }
      }
    }
    return map;
  }, [currentData.calendarEvents, days]);

  const todayKey = formatDateKey(dateOnly());
  const wfoCount = Math.max(0, days.length - currentData.wfhCount);

  const handleToggleDayMode = async (dateKey: string, currentIsWfh: boolean) => {
    if (!currentData.selectedUser) return;
    const targetUserId = currentData.selectedUser.id;
    const filtered = currentData.schedules.filter((s) => getDateKey(s.workDate) !== dateKey);
    const newSchedules = currentIsWfh ? filtered : [...filtered, { workDate: dateKey, workMode: "WFH", note: "WFH set by Super Admin" }];
    const newWfhCount = currentIsWfh ? Math.max(0, currentData.wfhCount - 1) : currentData.wfhCount + 1;

    setCache((prev) => ({ ...prev, [cacheKey]: { ...currentData, schedules: newSchedules, wfhCount: newWfhCount } }));
    try {
      if (currentIsWfh) await resetWfoScheduleAction(targetUserId, dateKey);
      else await setWfhScheduleAction(targetUserId, dateKey);
    } catch (err) {
      console.error("Failed to toggle schedule:", err);
      loadData(selectedMonthKey, selectedStudioId, selectedUserId);
    }
  };

  const runBatchAndReload = (fn: (userId: string) => Promise<unknown>) => {
    if (!currentData.selectedUser) return;
    const userId = currentData.selectedUser.id;
    startTransition(async () => {
      try {
        await fn(userId);
        const res = await fetchScheduleDataAction({ monthKey: selectedMonthKey, filterStudioId: selectedStudioId, selectedUserId: userId });
        setCache((prev) => ({ ...prev, [cacheKey]: res }));
      } catch (err) {
        console.error("Schedule batch action failed:", err);
      }
    });
  };

  return (
    <div className={cn("space-y-6 w-full max-w-full transition-opacity duration-200", isPending && "opacity-65")}>
      <ScheduleKpiStrip
        usersCount={currentData.users.length}
        selectedStudioId={selectedStudioId}
        wfoCount={wfoCount}
        wfhCount={currentData.wfhCount}
        eventsCount={currentData.calendarEvents.length}
        isPending={isPending}
      />

      <ScheduleToolbar
        isSuperAdmin={isSuperAdmin}
        studios={studios}
        selectedStudioId={selectedStudioId}
        onSwitchStudio={(sId) => loadData(selectedMonthKey, sId, "")}
        users={currentData.users}
        selectedUser={currentData.selectedUser}
        onSwitchUser={(uId) => loadData(selectedMonthKey, selectedStudioId, uId)}
        selectedMonthKey={selectedMonthKey}
        monthLabel={currentData.monthLabel}
        currentYear={currentYear}
        prevMonthKey={prevMonthKey}
        nextMonthKey={nextMonthKey}
        onSwitchMonth={(mKey) => loadData(mKey, selectedStudioId, selectedUserId)}
        isPending={isPending}
        onSetFridaysWfh={() =>
          runBatchAndReload((userId) =>
            batchSetScheduleAction({
              userId,
              dateKeys: days.filter((d) => d.date.getDay() === 5).map((d) => d.dateKey),
              mode: "WFH",
            })
          )
        }
        onResetMonth={() => runBatchAndReload((userId) => resetMonthScheduleAction({ userId, monthKey: selectedMonthKey }))}
      />

      <ScheduleGrid
        selectedUser={currentData.selectedUser}
        wfoCount={wfoCount}
        wfhCount={currentData.wfhCount}
        prevMonthDays={prevMonthDays}
        nextMonthDays={nextMonthDays}
        days={days}
        todayKey={todayKey}
        isSuperAdmin={isSuperAdmin}
        offDaysOfWeek={currentData.offDaysOfWeek}
        optionalDaysOfWeek={currentData.optionalDaysOfWeek}
        scheduleByDate={scheduleByDate}
        attendanceMap={attendanceMap}
        holidayMap={holidayMap}
        onToggleDayMode={handleToggleDayMode}
      />
    </div>
  );
}
