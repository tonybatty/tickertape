// Feature: morning-paper, Property 4: Dates are right for every day
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CITIES } from "../../src/receipt/cities.js";
import { addDays, dateInWords, dateInZone, dayNumber, parseDateKey } from "../../src/receipt/date.js";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dateArb = fc.integer({ min: dayNumber("2000-01-01"), max: dayNumber("2100-12-31") }).map((n) => addDays("1970-01-01", n));

describe("Property 4: Dates are right for every day", () => {
  it("round trips, counts days and names the weekday", () => {
    fc.assert(
      fc.property(dateArb, fc.integer({ min: -5000, max: 5000 }), (d, n) => {
        expect(addDays(addDays(d, n), -n)).toBe(d);
        expect(dayNumber(addDays(d, 1))).toBe(dayNumber(d) + 1);
        const [y, m, day] = d.split("-").map(Number) as [number, number, number];
        expect(dateInWords(d).split(" ")[0]).toBe(WEEKDAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()]);
        expect(parseDateKey(d)).toBe(d);
      }),
      { numRuns: 100 },
    );
    for (const bad of ["2026-02-30", "2026-13-01", "not a date", "2026-1-01", ""]) expect(parseDateKey(bad)).toBeNull();
  });

  it("dateInZone equals the Intl date", () => {
    fc.assert(
      fc.property(fc.integer({ min: 946684800000, max: 4133894400000 }), fc.constantFrom(...CITIES), (ms, city) => {
        const parts = new Intl.DateTimeFormat("en-GB", { timeZone: city.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ms);
        const get = (t: string) => parts.find((p) => p.type === t)!.value;
        expect(dateInZone(ms, city.timeZone)).toBe(`${get("year")}-${get("month")}-${get("day")}`);
      }),
      { numRuns: 100 },
    );
  });
});
