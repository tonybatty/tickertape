import type { DateKey } from "./types.js";

// Dates as plain "YYYY-MM-DD" text. The days-from-civil arithmetic needs no Date object, so nothing here
// reads the clock or a time zone, except `dateInZone`, which asks Intl about an instant it is given.

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function daysFromCivil(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function civilFromDays(days: number): [number, number, number] {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  return [yoe + era * 400 + (month <= 2 ? 1 : 0), month, day];
}

const pad = (n: number, width: number): string => String(n).padStart(width, "0");

function split(date: DateKey): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new RangeError(`Not a date key: ${date}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Days since 1970-01-01, civil calendar. */
export function dayNumber(date: DateKey): number {
  const [y, m, d] = split(date);
  return daysFromCivil(y, m, d);
}

export function fromDayNumber(days: number): DateKey {
  const [y, m, d] = civilFromDays(days);
  return `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`;
}

export function addDays(date: DateKey, n: number): DateKey {
  return fromDayNumber(dayNumber(date) + n);
}

/** Strict YYYY-MM-DD, real dates only. */
export function parseDateKey(text: string): DateKey | null {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [y, m, d] = split(text);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return fromDayNumber(daysFromCivil(y, m, d)) === text ? text : null;
}

/** The calendar date of an instant in a time zone, from Intl. */
export function dateInZone(nowMs: number, timeZone: string): DateKey {
  const text = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(nowMs);
  return text;
}

/** 0 is Sunday. 1970-01-01 was a Thursday. */
export function weekdayIndex(date: DateKey): number {
  return (((dayNumber(date) + 4) % 7) + 7) % 7;
}

export function dateInWords(date: DateKey): string {
  const [y, m, d] = split(date);
  return `${WEEKDAYS[weekdayIndex(date)]} ${d} ${MONTHS[m - 1]} ${y}`;
}

export function yearOf(date: DateKey): number {
  return split(date)[0];
}

export function monthOf(date: DateKey): number {
  return split(date)[1];
}

export function dayOfMonth(date: DateKey): number {
  return split(date)[2];
}

export function dayOfYear(date: DateKey): number {
  return dayNumber(date) - daysFromCivil(yearOf(date), 1, 1) + 1;
}
