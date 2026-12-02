import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Feature: site, CI. Validates: Requirement 10.10
// Both workflows install Chromium for the site's own playwright dependency, after the install and before `pnpm test`.
const dir = fileURLToPath(new URL("../../.github/workflows/", import.meta.url));
const read = (name: string): string => readFileSync(dir + name, "utf8");

function checkOrder(text: string): void {
  const install = text.indexOf("pnpm install --frozen-lockfile");
  const browser = text.indexOf("- run: pnpm --filter @tickertape/site exec playwright install --with-deps chromium");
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
