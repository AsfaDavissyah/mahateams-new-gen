import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { computePersonalAttendanceStats } from "@/data/attendance-history";

describe("computePersonalAttendanceStats", () => {
  it("computes counts, rates, and summed late/early minutes accurately", () => {
    const stats = computePersonalAttendanceStats([
      { status: "ON_TIME", workMode: "WFO", lateMinutes: 0, earlyCheckoutMinutes: 0 },
      { status: "PRESENT", workMode: "WFH", lateMinutes: 0, earlyCheckoutMinutes: 5 },
      { status: "LATE", workMode: "WFO", lateMinutes: 18, earlyCheckoutMinutes: 0 },
      { status: "WFH", workMode: "WFH", lateMinutes: 0, earlyCheckoutMinutes: 0 },
      { status: "ALPHA", workMode: "WFO", lateMinutes: 0, earlyCheckoutMinutes: 0 },
      { status: "SICK", workMode: "WFO", lateMinutes: 0, earlyCheckoutMinutes: 0 },
      { status: "LEAVE", workMode: "WFO", lateMinutes: 0, earlyCheckoutMinutes: 0 },
    ]);

    expect(stats).toEqual({
      total: 7,
      onTime: 2,
      late: 1,
      wfh: 2,
      alpha: 1,
      leave: 2,
      onTimeRate: Math.round((2 / 7) * 100),
      totalLateMinutes: 18,
      totalEarlyMinutes: 5,
    });
  });

  it("returns 100% onTimeRate for empty month", () => {
    expect(computePersonalAttendanceStats([])).toEqual({
      total: 0,
      onTime: 0,
      late: 0,
      wfh: 0,
      alpha: 0,
      leave: 0,
      onTimeRate: 100,
      totalLateMinutes: 0,
      totalEarlyMinutes: 0,
    });
  });
});
