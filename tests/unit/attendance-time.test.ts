import { describe, expect, it } from "vitest";
import {
  dateOnlyFromKey,
  getDayOfWeek,
  getJakartaDateKey,
  getJakartaMinutes,
  isBirthdayToday,
  timeToMinutes,
} from "@/lib/attendance/attendance-time";

describe("dateOnlyFromKey", () => {
  it("returns UTC midnight for a date key", () => {
    expect(dateOnlyFromKey("2026-07-15").toISOString()).toBe("2026-07-15T00:00:00.000Z");
  });
});

describe("getJakartaDateKey", () => {
  it("converts UTC to the Jakarta calendar date", () => {
    // 17:00 UTC is already the next day in Jakarta (UTC+7).
    expect(getJakartaDateKey(new Date("2026-07-15T17:00:00.000Z"))).toBe("2026-07-16");
  });

  it("keeps the same day before the UTC+7 boundary", () => {
    expect(getJakartaDateKey(new Date("2026-07-15T16:59:00.000Z"))).toBe("2026-07-15");
  });
});

describe("getJakartaMinutes", () => {
  it("converts UTC to minutes since midnight in Jakarta", () => {
    // 01:30 UTC is 08:30 in Jakarta.
    expect(getJakartaMinutes(new Date("2026-07-15T01:30:00.000Z"))).toBe(510);
  });

  it("wraps around midnight correctly", () => {
    expect(getJakartaMinutes(new Date("2026-07-15T17:00:00.000Z"))).toBe(0);
  });
});

describe("timeToMinutes", () => {
  it("parses an HH:mm clock value", () => {
    expect(timeToMinutes("08:00", "09:00")).toBe(480);
    expect(timeToMinutes("16:30", "09:00")).toBe(990);
  });

  it("falls back when the value is missing", () => {
    expect(timeToMinutes(null, "08:00")).toBe(480);
    expect(timeToMinutes(undefined, "16:00")).toBe(960);
  });
});

describe("getDayOfWeek", () => {
  it("returns ISO weekday numbers with Sunday as 7", () => {
    expect(getDayOfWeek("2026-07-15")).toBe(3); // Wednesday
    expect(getDayOfWeek("2026-07-18")).toBe(6); // Saturday
    expect(getDayOfWeek("2026-07-19")).toBe(7); // Sunday
  });
});

describe("isBirthdayToday", () => {
  it("returns false for empty or invalid birth dates", () => {
    expect(isBirthdayToday(null, new Date("2026-07-15T10:00:00.000Z"))).toBe(false);
    expect(isBirthdayToday("invalid", new Date("2026-07-15T10:00:00.000Z"))).toBe(false);
  });

  it("matches UTC birth date month/day against Asia/Jakarta today", () => {
    // 2026-07-15T17:00:00.000Z is July 16 in Jakarta (UTC+7).
    const jakartaJuly16 = new Date("2026-07-15T17:00:00.000Z");
    expect(isBirthdayToday(new Date("1998-07-16T00:00:00.000Z"), jakartaJuly16)).toBe(true);
    expect(isBirthdayToday(new Date("1998-07-15T00:00:00.000Z"), jakartaJuly16)).toBe(false);
  });
});
