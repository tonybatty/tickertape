// Feature: morning-paper, Property 6: Sun times are worked out right and printed in local time
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CITIES, cityById } from "../../src/receipt/cities.js";
import { addDays } from "../../src/receipt/date.js";
import { formatDuration, formatLocalTime, skyLines, sunTimes } from "../../src/receipt/sun.js";
import { WORDS } from "../../src/receipt/words.js";
import { SUN_ALMANAC } from "./almanac.js";

const minutesOf = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const near = (a: string, b: string): number => {
  const d = Math.abs(minutesOf(a) - minutesOf(b));
  return Math.min(d, 1440 - d);
};

describe("Property 6: Sun times are worked out right and printed in local time", () => {
  it("matches all 24 almanac rows, times within 3 minutes", () => {
    expect(SUN_ALMANAC.length).toBe(24);
    for (const row of SUN_ALMANAC) {
      const city = cityById(row.cityId)!;
      const sun = sunTimes(row.date, city.lat, city.lon);
      expect(sun.kind, `${row.cityId} ${row.date} kind`).toBe(row.kind);
      if (sun.kind !== "day" || row.kind !== "day") continue;
      expect(near(formatLocalTime(sun.sunriseMs, city.timeZone), row.sunrise), `${row.cityId} ${row.date} sunrise`).toBeLessThanOrEqual(3);
      expect(near(formatLocalTime(sun.sunsetMs, city.timeZone), row.sunset), `${row.cityId} ${row.date} sunset`).toBeLessThanOrEqual(3);
    }
  });

  it("gives Tromso polar day in June and polar night in December", () => {
    const t = cityById("tromso")!;
    expect(sunTimes("2026-06-21", t.lat, t.lon).kind).toBe("polar-day");
    expect(sunTimes("2026-12-21", t.lat, t.lon).kind).toBe("polar-night");
    expect(skyLines({ date: "2026-12-21", place: t, haunt: false })[0]).toBe(WORDS.polarNight);
  });

  it("holds for random dates and listed cities", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 36500 }), fc.constantFrom(...CITIES), (offset, city) => {
        const date = addDays("2000-01-01", offset);
        const sun = sunTimes(date, city.lat, city.lon);
        const lines = skyLines({ date, place: city, haunt: false });
        if (sun.kind === "day") {
          expect(sun.sunsetMs).toBeGreaterThan(sun.sunriseMs);
          const rise = Math.round(sun.sunriseMs / 60000);
          const set = Math.round(sun.sunsetMs / 60000);
          const riseText = formatLocalTime(rise * 60000, city.timeZone);
          const setText = formatLocalTime(set * 60000, city.timeZone);
          expect(riseText).toMatch(/^\d\d:\d\d$/);
          expect(riseText).toBe(
            new Intl.DateTimeFormat("en-GB", { timeZone: city.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(rise * 60000),
          );
          expect(lines).toEqual([`Sunrise ${riseText}`, `Sunset ${setText}`, `Daylight ${formatDuration(set - rise)}`, WORDS.skyLabel]);
        } else {
          expect(lines.join(" ")).not.toMatch(/\d\d:\d\d/);
          expect([WORDS.polarDay, WORDS.polarNight]).toContain(lines[0]);
        }
      }),
      { numRuns: 100 },
    );
  });
});
