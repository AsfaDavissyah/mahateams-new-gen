"use client";

import { useState } from "react";
import {
  ATTENDANCE_STATUS_LABEL,
  ATTENDANCE_STATUS_STYLE,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_STYLE,
  REQUEST_TYPE_LABEL,
  REQUEST_TYPE_STYLE,
} from "@/lib/signals/labels";

export type UserWithPlacementInfo = {
  name: string;
  email: string;
  role?: string;
  defaultStudioId?: string | null;
  defaultStudio: { name: string } | null;
  placements?: { studioId: string; studio: { name: string } | null }[];
};

export type RequestItem = {
  id: string;
  userId: string;
  type: string;
  status: string;
  startDate: Date;
  endDate: Date;
  reason: string;
  attachmentUrl: string | null;
  reviewerId: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: UserWithPlacementInfo;
  reviewer: { name: string } | null;
};

export type CorrectionItem = {
  id: string;
  attendanceRecordId: string;
  requestedById: string;
  approvedById: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  proposedCheckInTime: string | null;
  proposedCheckOutTime: string | null;
  wfhPlan?: string | null;
  wfhReport?: string | null;
  reason: string;
  attachmentUrl: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  requestedBy: UserWithPlacementInfo;
  attendanceRecord: { attendanceDate: Date } | null;
  approvedBy: { name: string } | null;
};

export type CurrentApprover = { id: string; role: string; defaultStudioId: string | null };

export const statusLabel = ATTENDANCE_STATUS_LABEL;
export const statusColor = ATTENDANCE_STATUS_STYLE;
export const requestTypeLabel = REQUEST_TYPE_LABEL;
export const requestTypeColor = REQUEST_TYPE_STYLE;
export const requestStatusLabel = REQUEST_STATUS_LABEL;
export const requestStatusColor = REQUEST_STATUS_STYLE;

export function getApprovalScope(
  targetUserId: string,
  targetUser: UserWithPlacementInfo,
  currentUser: CurrentApprover
) {
  const activePlacement = targetUser.placements?.[0];
  const activeStudioId = activePlacement?.studioId ?? targetUser.defaultStudioId;
  const activeStudioName = activePlacement?.studio?.name ?? targetUser.defaultStudio?.name ?? "Studio";
  const isRequiresSuperAdmin =
    currentUser.role === "ADMIN" &&
    (targetUser.role === "ADMIN" || targetUser.role === "SUPER_ADMIN" || targetUserId === currentUser.id);
  const isReviewableByAdmin =
    currentUser.role === "SUPER_ADMIN" ||
    (!isRequiresSuperAdmin && activeStudioId === currentUser.defaultStudioId);
  return { activePlacement, activeStudioName, isRequiresSuperAdmin, isReviewableByAdmin };
}

export interface HistoryFilterOptions {
  from?: string;
  to?: string;
  status?: string;
}

const jakartaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toDateKey(value: Date | string): string {
  return jakartaDateFormatter.format(new Date(value));
}

export function filterAndSortRequests(
  list: RequestItem[],
  query: string,
  sortField: string,
  sortAsc: boolean,
  filters?: HistoryFilterOptions,
) {
  const q = query.toLowerCase().trim();
  const statusFilter = filters?.status && filters.status !== "ALL" ? filters.status : undefined;
  const from = filters?.from;
  const to = filters?.to;

  const filtered = list.filter((r) => {
    if (q && !r.user.name.toLowerCase().includes(q)) return false;
    if (statusFilter && r.status !== statusFilter) return false;
    if (from || to) {
      const startKey = toDateKey(r.startDate);
      const endKey = toDateKey(r.endDate);
      if (to && startKey > to) return false;
      if (from && endKey < from) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";
    if (sortField === "name") { aVal = a.user.name.toLowerCase(); bVal = b.user.name.toLowerCase(); }
    else if (sortField === "studio") { aVal = (a.user.defaultStudio?.name ?? "").toLowerCase(); bVal = (b.user.defaultStudio?.name ?? "").toLowerCase(); }
    else if (sortField === "type") { aVal = a.type; bVal = b.type; }
    else if (sortField === "startDate") { aVal = new Date(a.startDate).getTime(); bVal = new Date(b.startDate).getTime(); }
    else if (sortField === "endDate") { aVal = new Date(a.endDate).getTime(); bVal = new Date(b.endDate).getTime(); }
    else if (sortField === "status") { aVal = a.status; bVal = b.status; }
    else if (sortField === "reviewer") { aVal = (a.reviewer?.name ?? "").toLowerCase(); bVal = (b.reviewer?.name ?? "").toLowerCase(); }
    else if (sortField === "createdAt") { aVal = new Date(a.createdAt).getTime(); bVal = new Date(b.createdAt).getTime(); }
    else if (sortField === "updatedAt") { aVal = new Date(a.updatedAt).getTime(); bVal = new Date(b.updatedAt).getTime(); }
    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });
}

export function filterAndSortCorrections(
  list: CorrectionItem[],
  query: string,
  sortField: string,
  sortAsc: boolean,
  filters?: HistoryFilterOptions,
) {
  const q = query.toLowerCase().trim();
  const statusFilter = filters?.status && filters.status !== "ALL" ? filters.status : undefined;
  const from = filters?.from;
  const to = filters?.to;

  const filtered = list.filter((c) => {
    if (q && !c.requestedBy.name.toLowerCase().includes(q)) return false;
    if (statusFilter && c.status !== statusFilter) return false;
    if (from || to) {
      if (!c.attendanceRecord) return false;
      const dateKey = toDateKey(c.attendanceRecord.attendanceDate);
      if (from && dateKey < from) return false;
      if (to && dateKey > to) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";
    if (sortField === "name") { aVal = a.requestedBy.name.toLowerCase(); bVal = b.requestedBy.name.toLowerCase(); }
    else if (sortField === "studio") { aVal = (a.requestedBy.defaultStudio?.name ?? "").toLowerCase(); bVal = (b.requestedBy.defaultStudio?.name ?? "").toLowerCase(); }
    else if (sortField === "date") {
      aVal = a.attendanceRecord ? new Date(a.attendanceRecord.attendanceDate).getTime() : 0;
      bVal = b.attendanceRecord ? new Date(b.attendanceRecord.attendanceDate).getTime() : 0;
    }
    else if (sortField === "previousStatus") { aVal = a.previousStatus ?? ""; bVal = b.previousStatus ?? ""; }
    else if (sortField === "newStatus") { aVal = a.newStatus ?? ""; bVal = b.newStatus ?? ""; }
    else if (sortField === "status") { aVal = a.status; bVal = b.status; }
    else if (sortField === "reviewer") { aVal = (a.approvedBy?.name ?? "").toLowerCase(); bVal = (b.approvedBy?.name ?? "").toLowerCase(); }
    else if (sortField === "createdAt") { aVal = new Date(a.createdAt).getTime(); bVal = new Date(b.createdAt).getTime(); }
    else if (sortField === "updatedAt") { aVal = new Date(a.updatedAt).getTime(); bVal = new Date(b.updatedAt).getTime(); }
    if (aVal < bVal) return sortAsc ? -1 : 1;
    if (aVal > bVal) return sortAsc ? 1 : -1;
    return 0;
  });
}

export function useTableSort(initialField: string, initialAsc = false) {
  const [sort, setSort] = useState({ field: initialField, asc: initialAsc });
  const toggle = (field: string) =>
    setSort((prev) => ({ field, asc: prev.field === field ? !prev.asc : true }));
  return [sort, toggle] as const;
}
