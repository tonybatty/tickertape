import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Feature: panel-and-status, Properties 1 to 6. The script builds the three pages, drives them in Chromium and exits 1 on a failed check:
// the panel's box is the same before, during and after a print and never overlaps the paper (1920, 1440, 1366, 1280 wide), the phone layout
// is unchanged, and no status line is cut for any status message at 1920 and 390 wide in both looks.
describe("panel and status line", () => {
  it("passes every check of site/scripts/panel-and-status-checks.ts", () => {
    const out = mkdtempSync(join(tmpdir(), "panel-status-test-"));
    try {
      const run = spawnSync(process.execPath, ["--import", "./kit/core/scripts/register.mjs", "site/scripts/panel-and-status-checks.ts", out, "after"], { cwd: join(import.meta.dirname, "../../.."), encoding: "utf8" });
      const problems = run.stdout.split("\n").filter((l) => /^(site|story|paper)-\d+-/.test(l));
      expect(problems, run.stdout.slice(-3000) + run.stderr.slice(-500)).toEqual([]);
      expect(run.stdout).toContain("ALL CHECKS PASSED");
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 600_000);
});
