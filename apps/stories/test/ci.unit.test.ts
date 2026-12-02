import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Requirement 17.3. The publish workflow belongs to the deploy build and is not read here.
const ci = readFileSync(fileURLToPath(new URL("../../../.github/workflows/ci.yml", import.meta.url)), "utf8");

describe("ci.yml", () => {
  it("installs the test browser after the install and before the tests", () => {
    const install = ci.indexOf("pnpm install --frozen-lockfile");
    const browser = ci.indexOf("pnpm --filter ./apps/stories exec playwright install --with-deps chromium-headless-shell");
    const test = ci.indexOf("pnpm test");
    expect(install).toBeGreaterThan(-1);
    expect(browser).toBeGreaterThan(install);
    expect(test).toBeGreaterThan(browser);
  });
});
