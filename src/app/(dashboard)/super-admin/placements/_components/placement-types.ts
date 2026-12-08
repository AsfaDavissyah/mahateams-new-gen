export type PlacementStatus = "ACTIVE" | "COMPLETED" | "CANCELLED";

export type Placement = {
  id: string;
  userId: string;
  user: { name: string; email: string };
  studioId: string;
  studio: { id: string; name: string };
  startDate: Date;
  endDate: Date | null;
  status: PlacementStatus;
  reason: string | null;
  createdAt: Date;
};

export type ExtendedUser = {
  id: string;
  name: string;
  email: string;
  defaultStudioId?: string | null;
  defaultStudio?: { id: string; name: string } | null;
  placements?: Array<{ studioId: string; studio: { name: string } }>;
};

export type StudioOption = {
  id: string;
  name: string;
};

export const PLACEMENT_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Active",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const PLACEMENT_STATUS_COLOR: Record<string, string> = {
  ACTIVE:
    "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
  COMPLETED:
    "bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900",
  CANCELLED:
    "bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900",
};

export function formatDateForInput(dVal: Date | string | null) {
  if (!dVal) return "";
  return new Date(dVal).toISOString().split("T")[0];
}

export function normalizePlacement(raw: {
  id: string;
  userId: string;
  user: { name: string; email: string };
  studioId: string;
  studio: { id: string; name: string };
  startDate: Date | string;
  endDate: Date | string | null;
  status: string;
  reason: string | null;
  createdAt: Date | string;
}): Placement {
  return {
    ...raw,
    status: raw.status as PlacementStatus,
    startDate: new Date(raw.startDate),
    endDate: raw.endDate ? new Date(raw.endDate) : null,
    createdAt: new Date(raw.createdAt),
  };
}
