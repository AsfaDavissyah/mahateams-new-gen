import type { DetailRecord } from "@/components/widgets/user-detail/user-detail-dialog";

export function defaultFromKey() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function defaultToKey() {
  const now = new Date();
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return last.toISOString().slice(0, 10);
}

/** Filters records by studio and search query, then sorts by the active column. */
export function filterAndSortAttendanceRecords(
  records: DetailRecord[],
  options: { studioFilter: string; searchQuery: string; sortField: string; sortAsc: boolean },
): DetailRecord[] {
  const { studioFilter, searchQuery, sortField, sortAsc } = options;
  const scopedRecords =
    studioFilter === "ALL" ? records : records.filter((record) => record.ownerStudio.name === studioFilter);

  const q = searchQuery.toLowerCase().trim();
  const searchedRecords = q
    ? scopedRecords.filter(
        (record) => record.user.name.toLowerCase().includes(q) || record.user.email.toLowerCase().includes(q),
      )
    : scopedRecords;

  return [...searchedRecords].sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";

    if (sortField === "name") {
      aVal = a.user.name.toLowerCase();
      bVal = b.user.name.toLowerCase();
    } else if (sortField === "date") {
      aVal = new Date(a.attendanceDate).getTime();
      bVal = new Date(b.attendanceDate).getTime();
    } else if (sortField === "studio") {
      aVal = a.ownerStudio.name.toLowerCase();
      bVal = b.ownerStudio.name.toLowerCase();
    } else if (sortField === "validation") {
      aVal = a.locationValidationStatus ?? "";
      bVal = b.locationValidationStatus ?? "";
    } else if (sortField === "distance") {
      aVal = a.distanceMeters ?? 0;
      bVal = b.distanceMeters ?? 0;
    } else if (sortField === "mode") {
      aVal = a.workMode;
      bVal = b.workMode;
    } else if (sortField === "status") {
      aVal = a.status;
      bVal = b.status;
    } else if (sortField === "checkin") {
      aVal = a.checkInAt ? new Date(a.checkInAt).getTime() : 0;
      bVal = b.checkInAt ? new Date(b.checkInAt).getTime() : 0;
    } else if (sortField === "checkout") {
      aVal = a.checkOutAt ? new Date(a.checkOutAt).getTime() : 0;
      bVal = b.checkOutAt ? new Date(b.checkOutAt).getTime() : 0;
    } else if (sortField === "late") {
      aVal = a.lateMinutes ?? 0;
      bVal = b.lateMinutes ?? 0;
    } else if (sortField === "early") {
      aVal = a.earlyCheckoutMinutes ?? 0;
      bVal = b.earlyCheckoutMinutes ?? 0;
    }

    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });
}

/** Attaches recent history and intern mentor metadata for the detail dialog. */
export function buildEnrichedDetailRecord(selectedRecord: DetailRecord | null, records: DetailRecord[]) {
  if (!selectedRecord) return null;

  type UserWithHistory = DetailRecord["user"] & {
    attendanceRecords?: DetailRecord[];
    internProfile?:
      | (NonNullable<DetailRecord["user"]["internProfile"]> & { mentor?: { name: string } | null })
      | null;
  };

  const detailUser = selectedRecord.user as UserWithHistory;
  const userAttendanceHistory = detailUser.attendanceRecords?.length
    ? detailUser.attendanceRecords
    : records.filter((r) => r.user.id === selectedRecord.user.id);

  const recentHistory = userAttendanceHistory.map((r) => ({
    id: r.id,
    attendanceDate:
      typeof r.attendanceDate === "string" ? r.attendanceDate : new Date(r.attendanceDate).toISOString().split("T")[0],
    workMode: r.workMode,
    status: r.status,
    checkInAt: r.checkInAt,
    checkOutAt: r.checkOutAt,
    lateMinutes: r.lateMinutes ?? 0,
  }));

  const user = {
    ...selectedRecord.user,
    internProfile: selectedRecord.user.internProfile
      ? {
          ...selectedRecord.user.internProfile,
          mentorName: detailUser.internProfile?.mentor?.name ?? detailUser.internProfile?.mentorName,
        }
      : null,
  };

  return {
    ...selectedRecord,
    user,
    recentHistory,
  };
}
