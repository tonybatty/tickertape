import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Feature: site, CI. Validates: Requirement 10.10
// The site's browser test uses the same playwright version as the apps (one lockfile entry), so the Chromium step the
// workflows already run before `pnpm test` is the one it needs. No workflow was edited for the site.
const dir = fileURLToPath(new URL("../../.github/workflows/", import.meta.url));
const read = (name: string): string => readFileSync(dir + name, "utf8");

function checkOrder(text: string): void {
  const install = text.indexOf("pnpm install --frozen-lockfile");
  const browser = text.search(/playwright install[^\n]*chromium/);
  const run = text.indexOf("- run: pnpm test");
  expect(install).toBeGreaterThan(-1);
  expect(browser).toBeGreaterThan(install);
  expect(run).toBeGreaterThan(browser);
}

describe("workflows", () => {
  test("ci.yml installs Chromium after the install and before the tests", () => checkOrder(read("ci.yml")));

  test("publish.yml does the same in its check job, and starts only by hand", () => {
    if (!existsSync(dir + "publish.yml")) return;
    const text = read("publish.yml");
    checkOrder(text);
    const triggers = /^on:\n((?:  .*\n)+)/m.exec(text)![1]!;
    expect(triggers.trim()).toBe("workflow_dispatch:");
  });

  test("no workflow starts a workflow", () => {
    for (const name of readdirSync(dir)) expect(read(name)).not.toContain("gh workflow run");
  });
});
