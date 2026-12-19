"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { fetchPersonalAttendanceDetailByDateAction } from "@/app/(dashboard)/member/_actions/calendar-actions";
import { RiwayatDetailSheet } from "@/app/(dashboard)/member/riwayat/_components/riwayat-detail-sheet";
import type { AttendanceRecordItem } from "@/app/(dashboard)/member/riwayat/_components/riwayat-helpers";
import { PersonalWorkCalendarClient } from "@/components/widgets/personal-work-calendar-client";
import type { PersonalCalendarMonthData } from "@/lib/calendar/calendar";

export function ProfileCalendarCard({
  initialData,
  initialMonthKey,
  maxCorrectionDays,
}: {
  initialData: PersonalCalendarMonthData;
  initialMonthKey?: string;
  maxCorrectionDays: number;
}) {
  const [detailCache, setDetailCache] = useState<Record<string, AttendanceRecordItem>>({});
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecordItem | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [, startTransition] = useTransition();

  const handleAttendanceSelect = (dateKey: string) => {
    const cached = detailCache[dateKey];
    if (cached) {
      setSelectedRecord(cached);
      setSheetOpen(true);
      return;
    }

    startTransition(async () => {
      try {
        const record = await fetchPersonalAttendanceDetailByDateAction({ dateKey });
        if (!record) {
          toast.error("Attendance details not found for this date.");
          return;
        }
        setDetailCache((prev) => ({ ...prev, [dateKey]: record }));
        setSelectedRecord(record);
        setSheetOpen(true);
      } catch {
        toast.error("Failed to load attendance details.");
      }
    });
  };

  return (
    <>
      <PersonalWorkCalendarClient
        initialData={initialData}
        initialMonthKey={initialMonthKey}
        onAttendanceSelect={handleAttendanceSelect}
      />
      <RiwayatDetailSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        record={selectedRecord}
        maxCorrectionDays={maxCorrectionDays}
      />
    </>
  );
}
