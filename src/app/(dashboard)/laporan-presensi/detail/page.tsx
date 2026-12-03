import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth";
import { materializeDailyAlpha } from "@/lib/attendance-alpha";
import {
  resolveReportRange,
  summarizeAttendanceStatuses,
} from "@/lib/attendance-report";
import {
  buildReportWhere,
  getAttendanceStatusGroups,
  getActiveStudios,
} from "@/data/attendance-report";
import {
  getMinusWorkdayData,
  getMetricDetailRecords,
} from "@/data/users";
import { DetailStatisticClient } from "./detail-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export type MetricType =
  | "TOTAL"
  | "ON_TIME"
  | "LATE"
  | "SICK"
  | "ALPHA"
  | "WFH"
  | "LEAVE"
  | "MINUS_WORKDAYS";

function normalizeMetric(val?: string): MetricType {
  const valid: MetricType[] = [
    "TOTAL",
    "ON_TIME",
    "LATE",
    "SICK",
    "ALPHA",
    "WFH",
    "LEAVE",
    "MINUS_WORKDAYS",
  ];
  return valid.includes(val as MetricType) ? (val as MetricType) : "TOTAL";
}

function normalizeMemberStatus(val?: string): "ALL" | "TEAM" | "INTERN" {
  if (val === "TEAM" || val === "INTERN") return val;
  return "ALL";
}

export default async function AttendanceDetailStatPage({
  searchParams,
}: {
  searchParams: Promise<{
    metric?: string;
    from?: string;
    to?: string;
    fromMonth?: string;
    toMonth?: string;
    studio?: string;
    memberStatus?: string;
    q?: string;
  }>;
}) {
  const [currentUser, params] = await Promise.all([
    requireUser(),
    searchParams,
  ]);

  const metric = normalizeMetric(params.metric);
  const range = resolveReportRange({
    from: params.from,
    to: params.to,
    fromMonth: params.fromMonth,
    toMonth: params.toMonth,
  });
  const { start, endExclusive } = range;
  const toKey = (date: Date) => date.toISOString().slice(0, 10);
  const memberStatus = normalizeMemberStatus(params.memberStatus);
  const searchQuery = (params.q || "").trim();

  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";

  // Materialize alpha records for current & previous day
  try {
    await materializeDailyAlpha();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    await materializeDailyAlpha(yesterday);
  } catch (err) {
    console.error("Auto Alpha materialization failed:", err);
  }

  // Determine selected studio
  let selectedStudioId: string | undefined = undefined;
  if (isSuperAdmin) {
    selectedStudioId =
      params.studio && params.studio !== "all" ? params.studio : undefined;
  } else {
    selectedStudioId = currentUser.defaultStudioId ?? "__unassigned__";
  }

  // Base filter for attendance records
  const baseWhere = buildReportWhere({ start, endExclusive, selectedStudioId });

  // Specific status filter based on metric
  let statusWhere: Prisma.AttendanceRecordWhereInput = {};
  if (metric === "ON_TIME") {
    statusWhere = { status: { in: ["ON_TIME", "PRESENT", "DISPENSATION"] } };
  } else if (metric === "LATE") {
    statusWhere = { status: "LATE" };
  } else if (metric === "SICK") {
    statusWhere = { status: "SICK" };
  } else if (metric === "ALPHA") {
    statusWhere = { status: "ALPHA" };
  } else if (metric === "WFH") {
    statusWhere = { status: "WFH" };
  } else if (metric === "LEAVE") {
    statusWhere = { status: { in: ["LEAVE", "PERMISSION"] } };
  }

  const detailWhere: Prisma.AttendanceRecordWhereInput = {
    ...baseWhere,
    ...(memberStatus !== "ALL" ? { user: { memberStatus } } : {}),
    ...(searchQuery
      ? {
          user: {
            OR: [
              { name: { contains: searchQuery, mode: "insensitive" } },
              { email: { contains: searchQuery, mode: "insensitive" } },
            ],
          },
        }
      : {}),
    ...statusWhere,
  };

  // Query summaries, records/users, and studios concurrently
  const [
    attendanceGroups,
    minusWorkdaysData,
    studios,
    attendanceRecords,
  ] = await Promise.all([
    // Attendance status group counts for quick metric counters
    getAttendanceStatusGroups(baseWhere),
    // Negative-workday users + count (metric MINUS_WORKDAYS)
    getMinusWorkdayData({
      studioId: selectedStudioId,
      memberStatus,
      searchQuery,
    }),
    // Active studios
    getActiveStudios(),
    // Fetch attendance records if metric != MINUS_WORKDAYS
    metric !== "MINUS_WORKDAYS"
      ? getMetricDetailRecords(detailWhere)
      : Promise.resolve([]),
  ]);
  const minusWorkdaysCount = minusWorkdaysData.count;
  const minusWorkdayUsers = minusWorkdaysData.users;

  const summary = summarizeAttendanceStatuses(attendanceGroups);
  const fullSummary = {
    ...summary,
    minusWorkdays: minusWorkdaysCount,
  };

  const serializedAttendanceRecords = attendanceRecords.map((r) => ({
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
    isManualCorrection: r.isManualCorrection,
    mood: r.mood,
    moodNote: r.moodNote,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    wfhPlan: r.wfhPlan,
    wfhReport: r.wfhReport,
    user: r.user,
    ownerStudio: r.ownerStudio,
    locationStudio: r.locationStudio,
  }));

  const serializedMinusWorkdayUsers = minusWorkdayUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    memberStatus: u.memberStatus,
    workDayBalance: u.workDayBalance,
    internStartDate: u.internProfile?.startDate ? u.internProfile.startDate.toISOString() : null,
    internEndDate: u.internProfile?.endDate ? u.internProfile.endDate.toISOString() : null,
    defaultStudio: u.defaultStudio,
    placementStudio: u.placements[0]?.studio ?? null,
    lastAttendance: u.attendanceRecords[0]
      ? {
          attendanceDate: u.attendanceRecords[0].attendanceDate.toISOString(),
          status: u.attendanceRecords[0].status,
        }
      : null,
  }));

  const currentStudioObj = studios.find((s) => s.id === selectedStudioId);
  const studioLabel =
    !selectedStudioId || selectedStudioId === "all"
      ? "All Studios"
      : currentStudioObj?.name ||
        currentUser.defaultStudio?.name ||
        "Admin Studio";

  const metricTitleMap: Record<MetricType, string> = {
    TOTAL: "Total Attendance",
    ON_TIME: "On Time",
    LATE: "Late",
    SICK: "Sick",
    ALPHA: "Alpha",
    WFH: "WFH",
    LEAVE: "Leave / Permission",
    MINUS_WORKDAYS: "Workday Debt",
  };

  return (
    <>
      <PageHeader badge="Filtered Statistics Details" title="Detail & Filtered Statistics" description={`Displaying data for ${metricTitleMap[metric] || metric} for ${range.label} (${studioLabel}).`} />
      <DetailStatisticClient
        currentUser={{
          id: currentUser.id,
          name: currentUser.name,
          role: currentUser.role,
          defaultStudioId: currentUser.defaultStudioId,
          defaultStudioName: currentUser.defaultStudio?.name ?? null,
        }}
        metric={metric}
        rangeFrom={toKey(range.start)}
        rangeTo={toKey(range.endExclusive)}
        selectedStudio={selectedStudioId || "all"}
        memberStatus={memberStatus}
        searchQuery={searchQuery}
        studios={studios}
        summary={fullSummary}
        attendanceRecords={serializedAttendanceRecords}
        minusWorkdayUsers={serializedMinusWorkdayUsers}
      />
    </>
  );
}
