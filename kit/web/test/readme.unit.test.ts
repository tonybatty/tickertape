import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { CONTROL_ORDER } from "../src/index.js";

// Validates: Requirement 16.2. The README lists the ten Controls in priority order.

describe("the README", () => {
  const readme = readFileSync(join(import.meta.dirname, "..", "README.md"), "utf8");

  test("lists the ten Controls in the order of Requirement 16.1", () => {
    const listed = [...readme.matchAll(/^\d+\.\s+`(\w+)`\s*$/gm)].map((m) => m[1]);
    expect(listed).toEqual([...CONTROL_ORDER]);
  });

  test("says the first six are the safe minimum", () => {
    expect(readme).toMatch(/first six are the safe minimum/);
  });
});
