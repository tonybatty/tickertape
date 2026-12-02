import { describe, expect, it } from "vitest";
import { dateInWords, dateInZone, parseDateKey } from "../../src/receipt/date.js";

describe("dates", () => {
  it("writes the date in words", () => {
    expect(dateInWords("2026-12-01")).toBe("Tuesday 1 December 2026");
  });
  it("knows leap years", () => {
    expect(parseDateKey("2028-02-29")).toBe("2028-02-29");
    expect(parseDateKey("2100-02-29")).toBeNull();
  });
  it("gives the date in a zone", () => {
    const ms = Date.UTC(2026, 11, 1, 23, 30);
    expect(dateInZone(ms, "Pacific/Auckland")).toBe("2026-12-02");
    expect(dateInZone(ms, "Europe/London")).toBe("2026-12-01");
  });
});
