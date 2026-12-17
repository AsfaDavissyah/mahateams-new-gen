import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  HeartPulse,
  Home,
} from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { StatCard } from "@/components/shared/card/stat-card";
import {
  buildReportWhere,
  getActiveStudios,
  getAttendanceStatusGroups,
  getReportDetailRecords,
} from "@/data/attendance-report";
import { materializeDailyAlpha } from "@/lib/attendance/attendance-alpha";
import {
  ATTENDANCE_STATUS_COLOR,
  ATTENDANCE_STATUS_LABEL,
  resolveReportRange,
  summarizeAttendanceStatuses,
} from "@/lib/attendance/attendance-report";
import { AttendanceReportExportClient } from "../export-client";
import { LaporanPresensiTabsClient } from "../laporan-presensi-tabs-client";

const FILTERABLE_STATUSES = [
  "ON_TIME",
  "LATE",
  "WFH",
  "SICK",
  "DISPENSATION",
  "LEAVE",
  "ALPHA",
] as const;

const toKey = (date: Date) => date.toISOString().slice(0, 10);

function normalizeStatus(value?: string) {
  return FILTERABLE_STATUSES.find((status) => status === value) ?? "ALL";
}

type Props = {
  userRole: string;
  defaultStudioId: string | null;
  params: {
    from?: string;
    to?: string;
    fromMonth?: string;
    toMonth?: string;
    month?: string;
    studio?: string;
    status?: string;
  };
};

/** Async Attendance Report metrics cards and tabs streamed inside Suspense. */
export async function LaporanPresensiContent({ userRole, defaultStudioId, params }: Props) {
  const status = normalizeStatus(params.status);
  const range = resolveReportRange(params);
  const { start, endExclusive } = range;
  const isSuperAdmin = userRole === "SUPER_ADMIN";

  try {
    await materializeDailyAlpha();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    await materializeDailyAlpha(yesterday);
  } catch (err) {
    console.error("Auto Alpha materialization failed:", err);
  }

  const selectedStudioId = !isSuperAdmin ? (defaultStudioId ?? "__unassigned__") : undefined;
  const baseWhere = buildReportWhere({ start, endExclusive, selectedStudioId });
  const detailWhere: Prisma.AttendanceRecordWhereInput = {
    ...baseWhere,
    ...(status !== "ALL" ? { status } : {}),
  };

  const [groups, records, studios] = await Promise.all([
    getAttendanceStatusGroups(baseWhere),
    getReportDetailRecords(detailWhere),
    getActiveStudios(),
  ]);

  const summary = summarizeAttendanceStatuses(groups);
  const metrics = [
    { metricKey: "TOTAL", label: "Total Attendance", value: summary.total, icon: ClipboardCheck, color: "text-blue-700" },
    { metricKey: "SICK", label: "Sick", value: summary.sick, icon: HeartPulse, color: "text-violet-700" },
    { metricKey: "LATE", label: "Late", value: summary.late, icon: Clock3, color: "text-orange-700" },
    { metricKey: "ON_TIME", label: "On Time", value: summary.onTime, icon: CheckCircle2, color: "text-emerald-700" },
    { metricKey: "ALPHA", label: "Alpha", value: summary.alpha, icon: AlertTriangle, color: "text-red-700" },
    { metricKey: "WFH", label: "WFH", value: summary.wfh, icon: Home, color: "text-sky-700" },
  ];

  const serializedRecords = records.map((r) => ({
    id: r.id,
    attendanceDate: r.attendanceDate.toISOString(),
    workMode: r.workMode,
    status: r.status,
    checkInAt: r.checkInAt ? r.checkInAt.toISOString() : null,
    checkOutAt: r.checkOutAt ? r.checkOutAt.toISOString() : null,
    lateMinutes: r.lateMinutes,
    earlyCheckoutMinutes: r.earlyCheckoutMinutes,
    locationValidationStatus: r.locationValidationStatus,
    distanceMeters: r.distanceMeters,
    checkInLatitude: r.checkInLatitude,
    checkInLongitude: r.checkInLongitude,
    checkOutLatitude: r.checkOutLatitude,
    checkOutLongitude: r.checkOutLongitude,
    isManualCorrection: r.isManualCorrection,
    mood: r.mood,
    moodNote: r.moodNote,
    user: {
      ...r.user,
      internProfile: r.user.internProfile
        ? {
            program: r.user.internProfile.program,
            institution: r.user.internProfile.institution,
            startDate: r.user.internProfile.startDate.toISOString(),
            endDate: r.user.internProfile.endDate.toISOString(),
            mentorName: r.user.internProfile.mentor?.name ?? null,
          }
        : null,
    },
    createdBy: r.createdBy,
    ownerStudio: r.ownerStudio,
    locationStudio: r.locationStudio,
    wfhPlan: r.wfhPlan,
    wfhReport: r.wfhReport,
  }));

  const studioScope = isSuperAdmin ? "all" : (defaultStudioId ?? "all");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <AttendanceReportExportClient records={serializedRecords} monthLabel={range.label} />
      </div>

      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={`/laporan-presensi/detail?metric=${metric.metricKey}&from=${toKey(range.start)}&to=${toKey(range.endExclusive)}&studio=${studioScope}`}
            className="block group transition-opacity group-hover:opacity-90"
          >
            <StatCard label={metric.label} value={metric.value.toLocaleString("id-ID")} icon={metric.icon} color={metric.color} />
          </Link>
        ))}
      </section>

      <LaporanPresensiTabsClient
        records={serializedRecords}
        statusColor={ATTENDANCE_STATUS_COLOR}
        statusLabel={ATTENDANCE_STATUS_LABEL}
        studios={studios}
        isSuperAdmin={isSuperAdmin}
        initialFrom={toKey(range.start)}
        initialTo={toKey(new Date(range.endExclusive.getTime() - 24 * 60 * 60 * 1000))}
        initialStatus={status}
        filterableStatuses={FILTERABLE_STATUSES}
      />
    </div>
  );
}
