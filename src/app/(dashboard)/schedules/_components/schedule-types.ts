export type ScheduleUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  memberStatus: string | null;
  defaultStudioId: string | null;
  defaultStudio: { name: string } | null;
  placements: Array<{
    studio: { name: string };
  }>;
};

export type ScheduleItem = {
  workDate: Date | string;
  workMode: string;
  note: string | null;
};

export type CalendarEventItem = {
  id: string;
  title: string;
  type: string;
  startDate: Date | string;
  endDate: Date | string;
};

export type AttendanceItem = {
  attendanceDate: Date | string;
  status: string;
  workMode: string;
};

export type ScheduleDataResponse = {
  users: ScheduleUser[];
  selectedUser: ScheduleUser | null;
  schedules: ScheduleItem[];
  wfhCount: number;
  calendarEvents: CalendarEventItem[];
  attendanceRecords: AttendanceItem[];
  offDaysOfWeek: number[];
  optionalDaysOfWeek: number[];
  monthLabel: string;
};
