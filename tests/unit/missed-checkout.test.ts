import { describe, expect, it } from "vitest";
import {
  isMissedCheckout,
  serializeMissedCheckoutPrompt,
  toAttendanceDateKey,
} from "@/lib/attendance/missed-checkout";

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

  it("serializes missed checkout prompt with saved vs missing activity report for WFO and WFH", () => {
    const wfoSaved = serializeMissedCheckoutPrompt(
      {
        id: "rec-1",
        attendanceDate: new Date("2026-12-08T00:00:00.000Z"),
        status: "ON_TIME",
        workMode: "WFO",
        checkInAt: new Date("2026-12-08T01:05:00.000Z"), // 08:05 WIB
        wfhPlan: null,
        wfhReport: "Finished dashboard UI",
      },
      { checkInTime: "08:00", checkOutTime: "16:00" },
    );
    expect(wfoSaved).toMatchObject({
      recordId: "rec-1",
      dateKey: "2026-12-08",
      workMode: "WFO",
      checkInTime: "08:05",
      defaultCheckOutTime: "16:05",
      scheduledDurationMinutes: 480,
      existingReport: "Finished dashboard UI",
      needsReport: false,
    });

    const wfhEmpty = serializeMissedCheckoutPrompt(
      {
        id: "rec-2",
        attendanceDate: new Date("2026-12-08T00:00:00.000Z"),
        status: "WFH",
        workMode: "WFH",
        checkInAt: new Date("2026-12-08T02:00:00.000Z"), // 09:00 WIB
        wfhPlan: "Build API",
        wfhReport: "   ",
      },
      { checkInTime: "08:00", checkOutTime: "17:00" },
    );
    expect(wfhEmpty).toMatchObject({
      recordId: "rec-2",
      workMode: "WFH",
      checkInTime: "09:00",
      defaultCheckOutTime: "18:00",
      scheduledDurationMinutes: 540,
      wfhPlan: "Build API",
      existingReport: null,
      needsReport: true,
    });
  });
});
