import type { Result } from "./types.js";

/** The one place the web address is set. See `kit/deploy/site.config.json`. */
export interface SiteSetting {
  /** The path every page lives under. Starts and ends with a slash. */
  base: string;
  /** The web address of the host, such as `https://example.github.io`, or empty until it is known. */
  origin: string;
}

function checkBase(base: unknown): string | null {
  if (typeof base !== "string") return "The base must be text.";
  if (!base.startsWith("/")) return "The base must start with a slash.";
  if (!base.endsWith("/")) return "The base must end with a slash.";
  if (base.includes("..")) return "The base must not contain two dots in a row.";
  if (base.includes("//")) return "The base must not contain two slashes in a row.";
  if (base.includes("?") || base.includes("#")) return "The base must not contain a question mark or a hash.";
  if (/\s/.test(base)) return "The base must not contain spaces.";
  return null;
}

function checkOrigin(origin: unknown): string | null {
  if (typeof origin !== "string") return "The origin must be text.";
  if (origin === "") return null;
  if (!/^https:\/\/[^/?#\s]+$/.test(origin)) {
    return "The origin must be empty, or start with https:// and a host name, with no path.";
  }
  return null;
}

/** Read and check the text of `site.config.json`. */
export function readSiteSetting(text: string): Result<SiteSetting> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, field: "site.config.json", message: "The site setting is not valid JSON. Fix the file and try again." };
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, field: "site.config.json", message: "The site setting must be an object with a base and an origin." };
  }
  const record = raw as Record<string, unknown>;
  const baseProblem = checkBase(record["base"]);
  if (baseProblem) return { ok: false, field: "base", message: baseProblem };
  const originProblem = checkOrigin(record["origin"]);
  if (originProblem) return { ok: false, field: "origin", message: originProblem };
  return { ok: true, value: { base: record["base"] as string, origin: record["origin"] as string } };
}
