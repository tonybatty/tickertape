import { describe, expect, it } from "vitest";
import { formatVersion, readBuildVersion } from "../src/version.js";

const sha = "3f9a2c1" + "0".repeat(33);
const now = () => new Date("2026-12-01T10:00:00Z");

describe("version examples", () => {
  it("formats a commit and a date", () => {
    expect(formatVersion({ commit: sha, date: "2026-12-03" })).toBe("Build 3f9a2c1, 3 December 2026");
    expect(formatVersion({ commit: sha, date: "2026-12-10" })).toBe("Build 3f9a2c1, 10 December 2026");
  });

  it("a missing commit gives a local build dated now, whose text is empty so no page shows it", () => {
    const read = readBuildVersion({}, now);
    expect(read.ok && read.value).toEqual({ commit: "local", date: "2026-12-01" });
    expect(read.ok && formatVersion(read.value)).toBe("");
  });

  it("a date that does not exist fails and names the variable", () => {
    const read = readBuildVersion({ TICKERTAPE_COMMIT: sha, TICKERTAPE_COMMIT_DATE: "2026-02-30" }, now);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.field).toBe("TICKERTAPE_COMMIT_DATE");
  });

  it("a 39-character commit fails and names the variable", () => {
    const read = readBuildVersion({ TICKERTAPE_COMMIT: sha.slice(1), TICKERTAPE_COMMIT_DATE: "2026-12-03" }, now);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.field).toBe("TICKERTAPE_COMMIT");
  });

  it("upper-case hex is refused", () => {
    const read = readBuildVersion({ TICKERTAPE_COMMIT: sha.toUpperCase(), TICKERTAPE_COMMIT_DATE: "2026-12-03" }, now);
    expect(read.ok).toBe(false);
  });
});
