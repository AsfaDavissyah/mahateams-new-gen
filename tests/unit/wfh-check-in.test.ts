import { describe, expect, it, vi } from "vitest";
import { claimAlphaAsWfhCheckIn } from "@/lib/attendance/wfh-check-in";
import type { Prisma } from "@/generated/prisma/client";

// Unit test tanpa DB — tx di-mock. Fokus perilaku refund saldo alpha
// (keputusan terkunci #3): refund/no-refund/idempotent. Lihat F10 §2.

type RecordShape = {
  id: string;
  status: string;
  checkInAt: Date | null;
  absenceBalanceApplied: boolean;
} | null;

function makeTx(record: RecordShape, balanceBefore = 0) {
  let workDayBalance = balanceBefore;
  const recordUpdate = vi.fn().mockResolvedValue({});
  const recordCreate = vi.fn().mockResolvedValue({});
  const userUpdate = vi.fn().mockImplementation(({ data }: { data: { workDayBalance?: { increment: number } } }) => {
    if (data.workDayBalance) workDayBalance += data.workDayBalance.increment;
    return {};
  });

  const tx = {
    attendanceRecord: {
      findUnique: vi.fn().mockResolvedValue(record),
      update: recordUpdate,
      create: recordCreate,
    },
    user: { update: userUpdate },
  } as unknown as Prisma.TransactionClient;

  return { tx, recordUpdate, recordCreate, userUpdate, getBalance: () => workDayBalance };
}

const TODAY_8AM = new Date("2026-12-03T01:00:00.000Z"); // 08:00 WIB
const OWNER = { userId: "u1", ownerStudioId: "s1", locationStudioId: "s1", wfhPlan: "kerja dari rumah", now: TODAY_8AM };

describe("claimAlphaAsWfhCheckIn", () => {
  it("refunds +1 workDayBalance when claiming an ALPHA record with absenceBalanceApplied: true", async () => {
    const { tx, recordUpdate, userUpdate, getBalance } = makeTx(
      { id: "r1", status: "ALPHA", checkInAt: null, absenceBalanceApplied: true },
      11 // alpha sudah memotong 1 → 11
    );

    const result = await claimAlphaAsWfhCheckIn(tx, OWNER);

    expect(result).toBe("claimed");
    expect(recordUpdate).toHaveBeenCalledTimes(1);
    expect(userUpdate).toHaveBeenCalledTimes(1);
    expect(getBalance()).toBe(12); // refund +1
  });

  it("does NOT refund when absenceBalanceApplied is false", async () => {
    const { tx, userUpdate, getBalance } = makeTx(
      { id: "r1", status: "ALPHA", checkInAt: null, absenceBalanceApplied: false },
      12
    );

    const result = await claimAlphaAsWfhCheckIn(tx, OWNER);

    expect(result).toBe("claimed");
    expect(userUpdate).not.toHaveBeenCalled();
    expect(getBalance()).toBe(12); // tidak berubah
  });

  it("is idempotent: calling twice never double-refunds", async () => {
    // Panggilan pertama: record ALPHA belum check-in.
    const first = makeTx(
      { id: "r1", status: "ALPHA", checkInAt: null, absenceBalanceApplied: true },
      11
    );
    expect(await claimAlphaAsWfhCheckIn(first.tx, OWNER)).toBe("claimed");
    expect(first.getBalance()).toBe(12);

    // Panggilan kedua: record sudah WFH + check-in (hasil panggilan pertama).
    const second = makeTx(
      { id: "r1", status: "WFH", checkInAt: TODAY_8AM, absenceBalanceApplied: false },
      12
    );
    expect(await claimAlphaAsWfhCheckIn(second.tx, OWNER)).toBe("unchanged");
    expect(second.getBalance()).toBe(12); // tidak naik lagi
  });

  it("creates a new WFH record when none exists (case 3 of the spec)", async () => {
    const { tx, recordCreate, userUpdate } = makeTx(null);

    const result = await claimAlphaAsWfhCheckIn(tx, OWNER);

    expect(result).toBe("created");
    expect(recordCreate).toHaveBeenCalledTimes(1);
    expect(userUpdate).not.toHaveBeenCalled();
  });
});
