import { describe, expect, it } from "vitest";
import { formatMinutesAsClock, getCheckoutEligibility } from "@/lib/attendance/checkout-policy";

// All timestamps are UTC; the module converts them to Jakarta (UTC+7).
const POLICY = { checkInTime: "08:00", checkOutTime: "16:00" };
// 01:00 UTC = 08:00 Jakarta.
const CHECK_IN_AT_08_00 = new Date("2026-07-15T01:00:00.000Z");

describe("getCheckoutEligibility", () => {
  it("requires a full scheduled workday before allowing checkout", () => {
    // 08:00 UTC = 15:00 Jakarta, one hour short of the 16:00 target.
    const result = getCheckoutEligibility({
      checkInAt: CHECK_IN_AT_08_00,
      now: new Date("2026-07-15T08:00:00.000Z"),
      policy: POLICY,
    });

    expect(result.allowedCheckoutMinutes).toBe(960); // 16:00
    expect(result.currentMinutes).toBe(900); // 15:00
    expect(result.remainingMinutes).toBe(60);
    expect(result.isAllowed).toBe(false);
  });

  it("allows checkout once the required minutes have elapsed", () => {
    const result = getCheckoutEligibility({
      checkInAt: CHECK_IN_AT_08_00,
      now: new Date("2026-07-15T09:00:00.000Z"), // 16:00 Jakarta
      policy: POLICY,
    });

    expect(result.isAllowed).toBe(true);
    expect(result.remainingMinutes).toBe(0);
    expect(result.earlyCheckoutMinutes).toBe(0);
  });

  it("derives the target from the actual check-in time, not the schedule", () => {
    // Late check-in at 09:00 Jakarta means the target moves to 17:00 Jakarta.
    const result = getCheckoutEligibility({
      checkInAt: new Date("2026-07-15T02:00:00.000Z"),
      now: new Date("2026-07-15T09:00:00.000Z"), // 16:00 Jakarta
      policy: POLICY,
    });

    expect(result.allowedCheckoutMinutes).toBe(1020); // 17:00
    expect(result.isAllowed).toBe(false);
    expect(result.remainingMinutes).toBe(60);
  });

  it("reports early checkout minutes against the scheduled checkout time", () => {
    const result = getCheckoutEligibility({
      checkInAt: CHECK_IN_AT_08_00,
      now: new Date("2026-07-15T07:00:00.000Z"), // 14:00 Jakarta
      policy: POLICY,
    });

    expect(result.earlyCheckoutMinutes).toBe(120);
  });

  it("falls back to the default 08:00-16:00 schedule without a policy", () => {
    const result = getCheckoutEligibility({
      checkInAt: CHECK_IN_AT_08_00,
      now: new Date("2026-07-15T09:00:00.000Z"),
    });

    expect(result.allowedCheckoutMinutes).toBe(960);
    expect(result.isAllowed).toBe(true);
  });
});

describe("formatMinutesAsClock", () => {
  it("formats minutes since midnight as HH.mm", () => {
    expect(formatMinutesAsClock(480)).toBe("08.00");
    expect(formatMinutesAsClock(510)).toBe("08.30");
    expect(formatMinutesAsClock(960)).toBe("16.00");
  });

  it("wraps past 24 hours", () => {
    expect(formatMinutesAsClock(1500)).toBe("01.00");
  });
});
