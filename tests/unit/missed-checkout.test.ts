import { describe, expect, it } from "vitest";
import { isMissedCheckout, toAttendanceDateKey } from "@/lib/attendance/missed-checkout";

describe("missed-checkout helper", () => {
  const todayKey = "2026-12-09";

  it("extracts YYYY-MM-DD from Date or ISO string", () => {
    expect(toAttendanceDateKey(new Date("2026-12-08T00:00:00.000Z"))).toBe("2026-12-08");
    expect(toAttendanceDateKey("2026-12-08T17:00:00.000Z")).toBe("2026-12-08");
  });

  it("flags past working record with check-in and null check-out", () => {
    expect(
      isMissedCheckout(
        {
          attendanceDate: new Date("2026-12-08T00:00:00.000Z"),
          status: "ON_TIME",
          checkInAt: new Date("2026-12-08T01:00:00.000Z"),
          checkOutAt: null,
        },
        todayKey,
      ),
    ).toBe(true);

    expect(
      isMissedCheckout(
        {
          attendanceDate: "2026-12-08T00:00:00.000Z",
          status: "WFH",
          checkInAt: "2026-12-08T01:00:00.000Z",
          checkOutAt: null,
        },
        todayKey,
      ),
    ).toBe(true);
  });

  it("does not flag today record that has not checked out yet", () => {
    expect(
      isMissedCheckout(
        {
          attendanceDate: new Date("2026-12-09T00:00:00.000Z"),
          status: "LATE",
          checkInAt: new Date("2026-12-09T02:00:00.000Z"),
          checkOutAt: null,
        },
        todayKey,
      ),
    ).toBe(false);
  });

  it("does not flag records that already checked out or have no check-in", () => {
    expect(
      isMissedCheckout(
        {
          attendanceDate: new Date("2026-12-08T00:00:00.000Z"),
          status: "ON_TIME",
          checkInAt: new Date("2026-12-08T01:00:00.000Z"),
          checkOutAt: new Date("2026-12-08T09:00:00.000Z"),
        },
        todayKey,
      ),
    ).toBe(false);

    expect(
      isMissedCheckout(
        {
          attendanceDate: new Date("2026-12-08T00:00:00.000Z"),
          status: "ALPHA",
          checkInAt: null,
          checkOutAt: null,
        },
        todayKey,
      ),
    ).toBe(false);

    expect(
      isMissedCheckout(
        {
          attendanceDate: new Date("2026-12-08T00:00:00.000Z"),
          status: "SICK",
          checkInAt: new Date("2026-12-08T01:00:00.000Z"),
          checkOutAt: null,
        },
        todayKey,
      ),
    ).toBe(false);
  });
});
