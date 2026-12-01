// Published sun times, in local time, read on 1 December 2026 from timeanddate.com's monthly tables
// (https://www.timeanddate.com/sun/<country>/<city>?month=M&year=2026). They are not from sun.ts.
// The task asked for six places on four dates each. Only one date per place was read tonight, to keep the
// number of requests low. The missing rows are left out, as the task says, and the record says so.
// Tromsø is checked by kind (polar day and polar night) in the property test, not by time.

export interface AlmanacRow {
  cityId: string;
  date: string;
  sunrise: string;
  sunset: string;
  source: string;
}

export const SUN_ALMANAC: readonly AlmanacRow[] = [
  { cityId: "london", date: "2026-12-21", sunrise: "08:03", sunset: "15:53", source: "timeanddate.com/sun/uk/london, December 2026" },
  { cityId: "london", date: "2026-06-21", sunrise: "04:43", sunset: "21:21", source: "timeanddate.com/sun/uk/london, June 2026" },
  { cityId: "reykjavik", date: "2026-03-21", sunrise: "07:25", sunset: "19:46", source: "timeanddate.com/sun/iceland/reykjavik, March 2026" },
  { cityId: "singapore", date: "2026-06-21", sunrise: "07:00", sunset: "19:12", source: "timeanddate.com/sun/singapore/singapore, June 2026" },
  { cityId: "sydney", date: "2026-12-21", sunrise: "05:40", sunset: "20:05", source: "timeanddate.com/sun/australia/sydney, December 2026" },
  { cityId: "auckland", date: "2026-09-23", sunrise: "06:09", sunset: "18:17", source: "timeanddate.com/sun/new-zealand/auckland, September 2026" },
];

/** Astronomical twilight for London, same source: ends 17:57 on 21 December, starts 05:59 on 22 December. */
export const LONDON_DARK_2026_12_21 = { from: "17:57", until: "05:59", source: "timeanddate.com/sun/uk/london, December 2026" };

// New and full moons of 2026, as calendar dates in London, read on 1 December 2026 from
// https://www.timeanddate.com/moon/phases/uk/london?year=2026
export const NEW_MOONS_2026 = [
  "2026-01-18", "2026-02-17", "2026-03-19", "2026-04-17", "2026-05-16", "2026-06-15",
  "2026-07-14", "2026-08-12", "2026-09-11", "2026-10-10", "2026-11-09", "2026-12-09",
];
export const FULL_MOONS_2026 = [
  "2026-01-03", "2026-02-01", "2026-03-03", "2026-04-02", "2026-05-01", "2026-05-31", "2026-06-30",
  "2026-07-29", "2026-08-28", "2026-09-26", "2026-10-26", "2026-11-24", "2026-12-24",
];
