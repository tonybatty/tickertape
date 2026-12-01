import { describe, expect, it } from "vitest";
import { ageOf, formatAge } from "../../src/receipt/data.js";

describe("ages", () => {
  it("writes minutes, then hours and minutes", () => {
    expect(formatAge(2520000)).toBe("42 min");
    expect(formatAge(11400000)).toBe("3 h 10 min");
  });
  it("prints no line for an age of 0", () => {
    expect(ageOf({ data: 1, fetchedAtMs: 500 }, 500)).toBeNull();
    expect(ageOf({ data: 1, fetchedAtMs: 0 }, 2520000)).toBe("42 min");
  });
});
