import { describe, expect, it } from "vitest";
import {
  calculateEffectiveWorkdays,
  getDurationLabel,
  isEffectiveOffDay,
} from "@/lib/calendar/workday-calc";

// Local-time constructors keep the test independent of the machine timezone,
// because workday-calc formats dates with date-fns in local time.
const wednesday = new Date(2026, 6, 15);
const sunday = new Date(2026, 6, 19);
const monday = new Date(2026, 6, 13);

describe("isEffectiveOffDay", () => {
  it("treats default studio off-days (Sunday and Monday) as off", () => {
    expect(isEffectiveOffDay({ date: sunday })).toBe(true);
    expect(isEffectiveOffDay({ date: monday })).toBe(true);
  });

  it("treats a regular weekday as a working day", () => {
    expect(isEffectiveOffDay({ date: wednesday })).toBe(false);
  });

  it("treats national holidays and company leave as off days", () => {
    expect(isEffectiveOffDay({ date: wednesday, holidayDates: ["2026-07-15"] })).toBe(true);
  });

  it("lets a replacement workday override an off day", () => {
    expect(
      isEffectiveOffDay({
        date: monday,
        holidayDates: ["2026-07-13"],
        replacementDates: ["2026-07-13"],
      }),
    ).toBe(false);
  });

  it("honours custom studio off-day configuration", () => {
    // Saturday off instead of the Sunday/Monday default.
    expect(isEffectiveOffDay({ date: new Date(2026, 6, 18), offDaysOfWeek: [6] })).toBe(true);
    expect(isEffectiveOffDay({ date: sunday, offDaysOfWeek: [6] })).toBe(false);
  });
});

describe("calculateEffectiveWorkdays", () => {
  it("counts working days and excludes studio off-days", () => {
    // Mon 13 Jul to Sun 19 Jul: Monday and Sunday are off.
    expect(calculateEffectiveWorkdays({ startDateStr: "2026-07-13", endDateStr: "2026-07-19" })).toEqual({
      workingDays: 5,
      offDays: 2,
      totalDays: 7,
    });
  });

  it("excludes holidays from the working day count", () => {
    expect(
      calculateEffectiveWorkdays({
        startDateStr: "2026-07-13",
        endDateStr: "2026-07-19",
        holidayDates: ["2026-07-15"],
      }),
    ).toEqual({ workingDays: 4, offDays: 3, totalDays: 7 });
  });

  it("counts a replacement workday as a working day", () => {
    expect(
      calculateEffectiveWorkdays({
        startDateStr: "2026-07-13",
        endDateStr: "2026-07-19",
        replacementDates: ["2026-07-13"],
      }),
    ).toEqual({ workingDays: 6, offDays: 1, totalDays: 7 });
  });

  it("treats a single day range as one day", () => {
    expect(calculateEffectiveWorkdays({ startDateStr: "2026-07-15" })).toEqual({
      workingDays: 1,
      offDays: 0,
      totalDays: 1,
    });
  });

  it("returns zeroes for empty or reversed ranges", () => {
    expect(calculateEffectiveWorkdays({ startDateStr: "" })).toEqual({
      workingDays: 0,
      offDays: 0,
      totalDays: 0,
    });
    expect(calculateEffectiveWorkdays({ startDateStr: "2026-07-19", endDateStr: "2026-07-13" })).toEqual({
      workingDays: 0,
      offDays: 0,
      totalDays: 0,
    });
  });
});

describe("getDurationLabel", () => {
  it("returns an empty label without a start date", () => {
    expect(getDurationLabel({ startDateStr: "" })).toBe("");
  });

  it("uses the singular form for one working day", () => {
    expect(getDurationLabel({ startDateStr: "2026-07-15" })).toBe("1 Working Day");
  });

  it("mentions excluded off-days", () => {
    expect(getDurationLabel({ startDateStr: "2026-07-13", endDateStr: "2026-07-19" })).toBe(
      "5 Working Days (2 Studio Off-days excluded)",
    );
  });

  it("reports a range made only of off-days", () => {
    expect(getDurationLabel({ startDateStr: "2026-07-19" })).toBe(
      "0 Working Days (1 Studio Off-day selected)",
    );
  });
});
