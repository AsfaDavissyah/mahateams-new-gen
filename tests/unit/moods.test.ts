import { describe, expect, it } from "vitest";
import { MOODS, getMood, isValidMoodKey } from "@/lib/signals/moods";

describe("MOODS", () => {
  it("defines a unique key for every mood", () => {
    const keys = MOODS.map((mood) => mood.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("isValidMoodKey", () => {
  it("accepts known mood keys in any casing", () => {
    expect(isValidMoodKey("HAPPY")).toBe(true);
    expect(isValidMoodKey("happy")).toBe(true);
    expect(isValidMoodKey("Caffeinated")).toBe(true);
  });

  it("rejects unknown keys", () => {
    expect(isValidMoodKey("SLEEPY")).toBe(false);
    expect(isValidMoodKey("")).toBe(false);
  });
});

describe("getMood", () => {
  it("returns the matching mood definition", () => {
    expect(getMood("TIRED").key).toBe("TIRED");
    expect(getMood("tired").key).toBe("TIRED");
  });

  it("falls back to NEUTRAL for empty or unknown values", () => {
    expect(getMood(null).key).toBe("NEUTRAL");
    expect(getMood(undefined).key).toBe("NEUTRAL");
    expect(getMood("UNKNOWN").key).toBe("NEUTRAL");
  });
});
