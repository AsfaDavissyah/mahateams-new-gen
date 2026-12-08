export type DayRule = {
  dayOfWeek: number;
  isWorkday: boolean;
  isOptional: boolean;
  workStartTime: string;
  workEndTime: string;
};

export type StudioPolicy = {
  checkInTime: string;
  checkOutTime: string;
  graceMinutes: number;
  alphaCutoffTime: string;
};

export type WorkdayStudio = {
  id: string;
  name: string;
  weekStartDay: number;
  weeklyWorkRules: DayRule[];
  policies: StudioPolicy[];
};

// Display order: Mon(1), Tue(2), Wed(3), Thu(4), Fri(5), Sat(6), Sun(0)
export const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const DAY_LABELS_DISPLAY = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const WEEK_START_OPTIONS = [
  { label: "Monday", value: 1 },
  { label: "Tuesday", value: 2 },
  { label: "Sunday", value: 0 },
  { label: "Saturday", value: 6 },
];

export const DEFAULT_STUDIO_POLICY: StudioPolicy = {
  checkInTime: "08:00",
  checkOutTime: "16:00",
  graceMinutes: 10,
  alphaCutoffTime: "12:00",
};

export function defaultRules(): DayRule[] {
  return DISPLAY_ORDER.map((day) => ({
    dayOfWeek: day,
    isWorkday: day >= 1 && day <= 5,
    isOptional: false,
    workStartTime: "08:00",
    workEndTime: "16:00",
  }));
}

export function cycleDayState(rule: DayRule): DayRule {
  if (!rule.isWorkday) return { ...rule, isWorkday: true, isOptional: false };
  if (!rule.isOptional) return { ...rule, isWorkday: true, isOptional: true };
  return { ...rule, isWorkday: false, isOptional: false };
}
