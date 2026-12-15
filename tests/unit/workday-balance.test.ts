import { describe, expect, it } from "vitest";
import { getCorrectionBalanceImpact, getRequestBalanceImpact } from "@/lib/calendar/workday-balance";

describe("getRequestBalanceImpact", () => {
  it("treats sick leave with a doctor note as debt-free", () => {
    expect(getRequestBalanceImpact("SICK", true, "TEAM")).toEqual({
      workdayBalanceDelta: 0,
      annualLeaveBalanceDelta: 0,
    });
  });

  it("charges one workday for sick leave without a note", () => {
    expect(getRequestBalanceImpact("SICK", false, "TEAM")).toEqual({
      workdayBalanceDelta: -1,
      annualLeaveBalanceDelta: 0,
    });
  });

  it("treats personal permission with a letter as debt-free", () => {
    expect(getRequestBalanceImpact("PERMISSION", true, "TEAM")).toEqual({
      workdayBalanceDelta: 0,
      annualLeaveBalanceDelta: 0,
    });
  });

  it("charges one workday for permission without a letter", () => {
    expect(getRequestBalanceImpact("PERMISSION", false, "TEAM")).toEqual({
      workdayBalanceDelta: -1,
      annualLeaveBalanceDelta: 0,
    });
  });

  it("deducts annual leave for TEAM members only", () => {
    expect(getRequestBalanceImpact("LEAVE", false, "TEAM")).toEqual({
      workdayBalanceDelta: 0,
      annualLeaveBalanceDelta: -1,
    });
    expect(getRequestBalanceImpact("LEAVE", false, "INTERN")).toEqual({
      workdayBalanceDelta: 0,
      annualLeaveBalanceDelta: 0,
    });
  });

  it("never charges dispensation or WFH", () => {
    expect(getRequestBalanceImpact("DISPENSATION", false, "TEAM")).toEqual({
      workdayBalanceDelta: 0,
      annualLeaveBalanceDelta: 0,
    });
    expect(getRequestBalanceImpact("WFH", false, "TEAM")).toEqual({
      workdayBalanceDelta: 0,
      annualLeaveBalanceDelta: 0,
    });
  });
});

describe("getCorrectionBalanceImpact", () => {
  it("refunds the workday balance when ALPHA becomes PRESENT", () => {
    expect(
      getCorrectionBalanceImpact("ALPHA", "PRESENT", {
        previousHasAttachment: false,
        newHasAttachment: false,
        previousAbsenceBalanceApplied: true,
      }),
    ).toEqual({ workdayBalanceDelta: 1, annualLeaveBalanceDelta: 0 });
  });

  it("charges the workday balance when PRESENT becomes ALPHA", () => {
    expect(
      getCorrectionBalanceImpact("PRESENT", "ALPHA", {
        previousHasAttachment: false,
        newHasAttachment: false,
      }),
    ).toEqual({ workdayBalanceDelta: -1, annualLeaveBalanceDelta: 0 });
  });

  it("restores annual leave when LEAVE becomes PRESENT", () => {
    expect(
      getCorrectionBalanceImpact("LEAVE", "PRESENT", {
        previousHasAttachment: false,
        newHasAttachment: false,
      }),
    ).toEqual({ workdayBalanceDelta: 0, annualLeaveBalanceDelta: 1 });
  });

  it("deducts annual leave when PRESENT becomes LEAVE", () => {
    expect(
      getCorrectionBalanceImpact("PRESENT", "LEAVE", {
        previousHasAttachment: false,
        newHasAttachment: false,
      }),
    ).toEqual({ workdayBalanceDelta: 0, annualLeaveBalanceDelta: -1 });
  });

  it("does not charge for permission that has a supporting letter", () => {
    expect(
      getCorrectionBalanceImpact("PERMISSION", "PRESENT", {
        previousHasAttachment: true,
        newHasAttachment: false,
      }),
    ).toEqual({ workdayBalanceDelta: 0, annualLeaveBalanceDelta: 0 });
  });

  it("reverses a previously applied extra workday credit", () => {
    expect(
      getCorrectionBalanceImpact("PRESENT", "PRESENT", {
        previousHasAttachment: false,
        newHasAttachment: false,
        previousExtraWorkdayApplied: true,
      }),
    ).toEqual({ workdayBalanceDelta: -1, annualLeaveBalanceDelta: 0 });
  });

  it("grants an extra workday credit when the new state earns it", () => {
    expect(
      getCorrectionBalanceImpact("PRESENT", "PRESENT", {
        previousHasAttachment: false,
        newHasAttachment: false,
        newExtraWorkdayApplied: true,
      }),
    ).toEqual({ workdayBalanceDelta: 1, annualLeaveBalanceDelta: 0 });
  });

  it("keeps balances untouched when nothing changes", () => {
    expect(
      getCorrectionBalanceImpact("PRESENT", "PRESENT", {
        previousHasAttachment: false,
        newHasAttachment: false,
      }),
    ).toEqual({ workdayBalanceDelta: 0, annualLeaveBalanceDelta: 0 });
  });
});
