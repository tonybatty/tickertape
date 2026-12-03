import type { Result } from "./types.js";

/** Every page source holds this token where the build version goes. */
export const VERSION_TOKEN = "%BUILD_VERSION%";

export interface BuildVersion {
  /** The full 40-character commit, or `local` for a build made outside the workflow. */
  commit: string;
  /** The date of the commit in UTC, as `YYYY-MM-DD`. */
  date: string;
}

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

function isRealDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** The one reader of the build version. `env` is a plain object of strings. */
export function readBuildVersion(
  env: Record<string, string | undefined>,
  now: () => Date,
): Result<BuildVersion> {
  const commit = env["TICKERTAPE_COMMIT"];
  if (commit === undefined || commit === "") {
    return { ok: true, value: { commit: "local", date: now().toISOString().slice(0, 10) } };
  }
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    return {
      ok: false,
      field: "TICKERTAPE_COMMIT",
      message: "TICKERTAPE_COMMIT must be a full commit hash: 40 characters, 0 to 9 and a to f. Check the step that sets it.",
    };
  }
  const date = env["TICKERTAPE_COMMIT_DATE"];
  if (date === undefined || !isRealDate(date)) {
    return {
      ok: false,
      field: "TICKERTAPE_COMMIT_DATE",
      message: "TICKERTAPE_COMMIT_DATE must be a real date written as YYYY-MM-DD. Check the step that sets it.",
    };
  }
  return { ok: true, value: { commit, date } };
}

/**
 * The Version_Text: `Build 3f9a2c1, 3 December 2026`. A local build has no commit, so its text is
 * empty: "Build local" is a builder's note and visitors never see it.
 */
export function formatVersion(version: BuildVersion): string {
  if (version.commit === "local") return "";
  const [y, m, d] = version.date.split("-").map(Number) as [number, number, number];
  return `Build ${version.commit.slice(0, 7)}, ${d} ${MONTHS[m - 1]} ${y}`;
}

/** Read a Version_Text back into its seven-character commit and its date. */
export function parseVersion(text: string): Result<{ commit7: string; date: string }> {
  const m = /^Build ([0-9a-f]{7}|local), (\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec(text.trim());
  const month = m ? MONTHS.findIndex((name) => name === m[3]) : -1;
  if (!m || month < 0) {
    return { ok: false, field: "version", message: `"${text}" is not a build version.` };
  }
  const date = `${m[4]}-${String(month + 1).padStart(2, "0")}-${m[2]!.padStart(2, "0")}`;
  return { ok: true, value: { commit7: m[1]!, date } };
}

/** Replace every token with the Version_Text. Fails if the page holds no token. */
export function stampPage(html: string, version: BuildVersion): Result<string> {
  if (!html.includes(VERSION_TOKEN)) {
    return { ok: false, field: "html", message: `The page has no ${VERSION_TOKEN} token to stamp.` };
  }
  return { ok: true, value: html.split(VERSION_TOKEN).join(formatVersion(version)) };
}
