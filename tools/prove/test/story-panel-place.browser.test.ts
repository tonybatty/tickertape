import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Feature: story-panel-place, Property 1. The script builds the Story dispenser, prints a story at 1920, 1440, 1366, 1280, 1024 and
// 390 wide in both looks, and exits 1 if the key panel ever covers the printer body or the status row, or, above 600 px, the paper.
describe("the Story dispenser key panel", () => {
  it("never overlaps the printer, and above 600 px never the paper", () => {
    const run = spawnSync(process.execPath, ["--import", "./kit/core/scripts/register.mjs", "site/scripts/story-panel-overlap.ts", "check"], {
      cwd: join(import.meta.dirname, "../../.."),
      encoding: "utf8",
    });
    expect(run.stdout, run.stdout.slice(-3000) + run.stderr.slice(-500)).toContain("NO OVERLAP");
    expect(run.status).toBe(0);
  }, 600_000);
});
