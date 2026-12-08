export type CalendarEventType =
  | "NATIONAL_HOLIDAY"
  | "COMPANY_LEAVE"
  | "REGULAR_OFF_DAY"
  | "REPLACEMENT_WORKDAY"
  | "STUDIO_EVENT";

export type Studio = { id: string; name: string };

export type CalendarEvent = {
  id: string;
  type: string;
  title: string;
  startDate: Date;
  endDate: Date;
  studioId: string | null;
  studio: { name: string } | null;
};

export type ExistingEvent = {
  id: string;
  type: CalendarEventType;
  title: string;
  startDate: string;
  endDate: string;
  studioId: string | null;
  isReplacementRequired: boolean;
  replacementDate: string | null;
  isFinalHoliday: boolean;
  note: string | null;
};

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const EVENT_TYPES = [
  { value: "NATIONAL_HOLIDAY", label: "🔴 National Holiday" },
  { value: "COMPANY_LEAVE", label: "🟠 Company Joint Leave" },
  { value: "REGULAR_OFF_DAY", label: "⚫ Regular Off Day" },
  { value: "REPLACEMENT_WORKDAY", label: "🟢 Replacement Workday" },
  { value: "STUDIO_EVENT", label: "🔵 Studio Event" },
];
