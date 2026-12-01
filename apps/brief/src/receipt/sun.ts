import { addDays, dayNumber, dayOfYear } from "./date.js";
import type { DateKey, Place } from "./types.js";
import { WORDS } from "./words.js";

// NOAA's general solar calculation.
// shortcut: the equations are accurate to about a minute and weak inside the polar circles on days near a
// change from sun to no sun. Replace with a full ephemeris if a test against the almanac fails by more than 3 minutes.

export type SunTimes = { kind: "day"; sunriseMs: number; sunsetMs: number } | { kind: "polar-day" } | { kind: "polar-night" };
export type DarkHours = { kind: "night"; fromMs: number; untilMs: number } | { kind: "none" } | { kind: "all-night" };

const RAD = Math.PI / 180;

function events(date: DateKey, lat: number, lon: number, zenithDeg: number): { rise: number; set: number } | "always-up" | "never-up" {
  const noonHour = (720 - 4 * lon) / 60;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear(date) - 1 + (noonHour - 12) / 24);
  const eqt =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);
  const cosH = Math.cos(zenithDeg * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
  if (cosH < -1) return "always-up";
  if (cosH > 1) return "never-up";
  const h = Math.acos(cosH) / RAD;
  const base = dayNumber(date) * 86_400_000;
  return { rise: base + (720 - 4 * (lon + h) - eqt) * 60_000, set: base + (720 - 4 * (lon - h) - eqt) * 60_000 };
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
  lines.push(WORDS.skyLabel);
  if (haunt) {
    const dark = darkHours(date, place.lat, place.lon);
    if (dark.kind === "night") {
      lines.push(`Full dark from ${formatLocalTime(dark.fromMs, place.timeZone)} until ${formatLocalTime(dark.untilMs, place.timeZone)}`);
    } else lines.push(dark.kind === "none" ? WORDS.notFullyDark : WORDS.fullyDarkAllNight);
  }
  return lines;
}
