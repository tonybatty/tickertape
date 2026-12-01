import { describe, expect, it } from "vitest";
import { cityById } from "../../src/receipt/cities.js";
import { darkHours, formatLocalTime, skyLines } from "../../src/receipt/sun.js";
import { LONDON_DARK_2026_12_21 } from "./almanac.js";

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

describe("dark hours", () => {
  it("gives London's full dark on midwinter night within 15 minutes of the almanac", () => {
    // The almanac's astronomical twilight (sun 18 degrees down), the same line the design uses.
    const london = cityById("london")!;
    const dark = darkHours("2026-12-21", london.lat, london.lon);
    expect(dark.kind).toBe("night");
    if (dark.kind !== "night") return;
    expect(Math.abs(minutes(formatLocalTime(dark.fromMs, london.timeZone)) - minutes(LONDON_DARK_2026_12_21.from))).toBeLessThanOrEqual(15);
    expect(Math.abs(minutes(formatLocalTime(dark.untilMs, london.timeZone)) - minutes(LONDON_DARK_2026_12_21.until))).toBeLessThanOrEqual(15);
  });

  it("says Tromso does not get fully dark at midsummer", () => {
    const t = cityById("tromso")!;
    expect(darkHours("2026-06-21", t.lat, t.lon).kind).toBe("none");
    expect(skyLines({ date: "2026-06-21", place: t, haunt: true })).toContain("It does not get fully dark tonight.");
  });
});
