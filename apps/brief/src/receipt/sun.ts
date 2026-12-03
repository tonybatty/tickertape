import { addDays, dayNumber } from "./date.js";
import type { DateKey, Place } from "./types.js";
import { WORDS } from "./words.js";

// NOAA's general solar calculation.
// shortcut: the equations are accurate to about a minute and weak inside the polar circles on days near a
// change from sun to no sun. Replace with a full ephemeris if a test against the almanac fails by more than 3 minutes.

export type SunTimes = { kind: "day"; sunriseMs: number; sunsetMs: number } | { kind: "polar-day" } | { kind: "polar-night" };
export type DarkHours = { kind: "night"; fromMs: number; untilMs: number } | { kind: "none" } | { kind: "all-night" };

const RAD = Math.PI / 180;

/**
 * Equation of time (minutes) and declination (radians) at an instant given in days since 1970-01-01 UTC.
 * These are the Julian-century formulas of NOAA's solar calculator spreadsheet (after Meeus). The shorter
 * Fourier series in design.md was 4 minutes out at Reykjavik in March, past the 3 minutes the test allows.
 */
function solarPosition(days: number): { eqt: number; decl: number } {
  const t = (days + 2440587.5 - 2451545) / 36525;
  const l0 = (((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) + 360) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c =
    Math.sin(m * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * t) + Math.sin(3 * m * RAD) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const appLong = l0 + c - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const eps = (eps0 + 0.00256 * Math.cos(omega * RAD)) * RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(appLong * RAD));
  const y = Math.tan(eps / 2) ** 2;
  const L = l0 * RAD;
  const M = m * RAD;
  const eqt =
    (4 / RAD) *
    (y * Math.sin(2 * L) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L) - 0.5 * y * y * Math.sin(4 * L) - 1.25 * e * e * Math.sin(2 * M));
  return { eqt, decl };
}

// The sun is taken at each event's own time (two passes from local noon), not at noon for the whole day.
// At Reykjavik in March the noon-only version was 4 minutes out.
function events(date: DateKey, lat: number, lon: number, zenithDeg: number): { rise: number; set: number } | "always-up" | "never-up" {
  const base = dayNumber(date) * 86_400_000;
  const noonMin = 720 - 4 * lon;
  const first = eventMinutes(date, lat, lon, zenithDeg, noonMin);
  if (typeof first === "string") return first;
  const rise = eventMinutes(date, lat, lon, zenithDeg, first.rise);
  const set = eventMinutes(date, lat, lon, zenithDeg, first.set);
  if (typeof rise === "string") return rise;
  if (typeof set === "string") return set;
  return { rise: base + rise.rise * 60_000, set: base + set.set * 60_000 };
}

function eventMinutes(
  date: DateKey,
  lat: number,
  lon: number,
  zenithDeg: number,
  atMinutes: number,
): { rise: number; set: number } | "always-up" | "never-up" {
  const { eqt, decl } = solarPosition(dayNumber(date) + atMinutes / 1440);
  const cosH = Math.cos(zenithDeg * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
  if (cosH < -1) return "always-up";
  if (cosH > 1) return "never-up";
  const h = Math.acos(cosH) / RAD;
  return { rise: 720 - 4 * (lon + h) - eqt, set: 720 - 4 * (lon - h) - eqt };
}

export function sunTimes(date: DateKey, lat: number, lon: number): SunTimes {
  const e = events(date, lat, lon, 90.833);
  if (e === "always-up") return { kind: "polar-day" };
  if (e === "never-up") return { kind: "polar-night" };
  return { kind: "day", sunriseMs: e.rise, sunsetMs: e.set };
}

/** Full dark is the sun 18 degrees below the horizon. From dusk of `date` to dawn of the next day. */
export function darkHours(date: DateKey, lat: number, lon: number): DarkHours {
  const dusk = events(date, lat, lon, 108);
  const dawn = events(addDays(date, 1), lat, lon, 108);
  if (dusk === "always-up" || dawn === "always-up") return { kind: "none" };
  if (dusk === "never-up" || dawn === "never-up") return { kind: "all-night" };
  return { kind: "night", fromMs: dusk.set, untilMs: dawn.rise };
}

export function formatLocalTime(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
}

export function formatDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** The words for the sky Section. */
export function skyLines(input: { date: DateKey; place: Pick<Place, "lat" | "lon" | "timeZone">; haunt: boolean }): string[] {
  const { date, place, haunt } = input;
  const sun = sunTimes(date, place.lat, place.lon);
  const lines: string[] = [];
  if (sun.kind === "day") {
    const riseMin = Math.round(sun.sunriseMs / 60000);
    const setMin = Math.round(sun.sunsetMs / 60000);
    lines.push(
      `${WORDS.sunrise} ${formatLocalTime(riseMin * 60000, place.timeZone)}`,
      `${WORDS.sunset} ${formatLocalTime(setMin * 60000, place.timeZone)}`,
      `${WORDS.daylight} ${formatDuration(setMin - riseMin)}`,
    );
  } else {
    lines.push(sun.kind === "polar-day" ? WORDS.polarDay : WORDS.polarNight);
  }
  // The Dark Hours (Haunt) carry no "worked out" line; the everyday Sky keeps it (spec paper-calm).
  if (!haunt) lines.push(WORDS.skyLabel);
  if (haunt) {
    const dark = darkHours(date, place.lat, place.lon);
    if (dark.kind === "night") {
      lines.push(`Full dark from ${formatLocalTime(dark.fromMs, place.timeZone)} until ${formatLocalTime(dark.untilMs, place.timeZone)}`);
    } else lines.push(dark.kind === "none" ? WORDS.notFullyDark : WORDS.fullyDarkAllNight);
  }
  return lines;
}
