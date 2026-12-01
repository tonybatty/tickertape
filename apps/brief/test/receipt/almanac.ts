// Published sun times for 2026: six places on four dates each (21 March, 21 June, 23 September, 21 December).
// Source: the sunrise-sunset.org API (https://api.sunrise-sunset.org/json?lat=<lat>&lng=<lon>&date=<date>&formatted=0),
// read on 1 December 2026 with each city's latitude and longitude from cities.ts. The API gives UTC; the times below are
// converted to each city's own time zone with Intl and cut to the minute. They are not from sun.ts.
// timeanddate.com blocks scripted reads, so it could not be used for the whole table. Its pages agreed with this source
// to the minute for London on 21 June and 21 December, which were read by hand first.
// Tromso has no sunrise or sunset on 21 June (polar day) or 21 December (polar night). Those two rows name the kind,
// and the sun test checks the kind instead of a time. A sunset after midnight (Reykjavik, 21 June) is 00:04 the next morning.

export interface AlmanacRow {
  cityId: string;
  date: string;
  /** "day" rows carry times. Polar rows carry the kind only. */
  kind: "day" | "polar-day" | "polar-night";
  sunrise: string;
  sunset: string;
  source: string;
}

const SOURCE = "sunrise-sunset.org API, read 2026-12-01";
const day = (cityId: string, date: string, sunrise: string, sunset: string): AlmanacRow => ({ cityId, date, kind: "day", sunrise, sunset, source: SOURCE });
const polar = (cityId: string, date: string, kind: "polar-day" | "polar-night"): AlmanacRow => ({ cityId, date, kind, sunrise: "", sunset: "", source: SOURCE });

export const SUN_ALMANAC: readonly AlmanacRow[] = [
  day("london", "2026-03-21", "06:00", "18:14"),
  day("london", "2026-06-21", "04:43", "21:21"),
  day("london", "2026-09-23", "06:48", "18:57"),
  day("london", "2026-12-21", "08:03", "15:53"),
  day("reykjavik", "2026-03-21", "07:23", "19:45"),
  day("reykjavik", "2026-06-21", "02:54", "00:04"),
  day("reykjavik", "2026-09-23", "07:14", "19:26"),
  day("reykjavik", "2026-12-21", "11:21", "15:29"),
  day("singapore", "2026-03-21", "07:08", "19:15"),
  day("singapore", "2026-06-21", "07:00", "19:12"),
  day("singapore", "2026-09-23", "06:53", "19:00"),
  day("singapore", "2026-12-21", "07:01", "19:04"),
  day("sydney", "2026-03-21", "06:58", "19:06"),
  day("sydney", "2026-06-21", "06:59", "16:53"),
  day("sydney", "2026-09-23", "05:43", "17:51"),
  day("sydney", "2026-12-21", "05:40", "20:05"),
  day("auckland", "2026-03-21", "07:24", "19:32"),
  day("auckland", "2026-06-21", "07:33", "17:11"),
  day("auckland", "2026-09-23", "06:09", "18:17"),
  day("auckland", "2026-12-21", "05:58", "20:39"),
  day("tromso", "2026-03-21", "05:37", "18:04"),
  polar("tromso", "2026-06-21", "polar-day"),
  day("tromso", "2026-09-23", "06:28", "18:44"),
  polar("tromso", "2026-12-21", "polar-night"),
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
