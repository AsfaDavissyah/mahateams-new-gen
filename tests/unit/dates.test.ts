import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTimeJakarta,
  formatMonthLabel,
  formatRangeLabel,
  getMonthRange,
  utcDateFromKey,
} from "@/lib/calendar/dates";

describe("formatDate", () => {
  it("returns placeholder for nullish input", () => {
    expect(formatDate(null)).toBe("-");
    expect(formatDate(undefined)).toBe("-");
  });

  it("formats UTC dates consistently across timezones", () => {
    expect(formatDate("2026-12-08T00:00:00.000Z")).toBe("Dec 08, 2026");
    expect(formatDate(new Date("2026-12-08T23:30:00.000Z"))).toBe("Dec 08, 2026");
  });

  it("includes short weekday when requested", () => {
    expect(formatDate("2026-12-08T00:00:00.000Z", true)).toBe("Tue, Dec 08, 2026");
  });
});

describe("formatDateTimeJakarta", () => {
  it("returns placeholder for nullish input", () => {
    expect(formatDateTimeJakarta(null)).toBe("-");
    expect(formatDateTimeJakarta(undefined)).toBe("-");
  });

  it("formats timestamps in Asia/Jakarta timezone", () => {
    // 17:30 UTC is 00:30 next day in WIB (UTC+7).
    expect(formatDateTimeJakarta("2026-12-08T17:30:00.000Z")).toBe("Dec 09, 2026, 12:30 AM");
  });
});

describe("range and month helpers", () => {
  it("formats exclusive end date as inclusive range label", () => {
    const { start, endExclusive } = getMonthRange("2026-03");
    expect(formatRangeLabel(start, endExclusive)).toBe("Mar 1, 2026 – Mar 31, 2026");
  });

  it("formats Indonesian month label in UTC", () => {
    expect(formatMonthLabel("2026-12")).toBe("Desember 2026");
  });

  it("creates UTC midnight Date from key", () => {
    expect(utcDateFromKey("2026-12-08").toISOString()).toBe("2026-12-08T00:00:00.000Z");
  });
});
