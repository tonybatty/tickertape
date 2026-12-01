import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "components");

// Requirement 20.3: no randomness, no clock, no DOM and no Node modules in the library.
it("keeps randomness, the clock, the DOM and node: imports out of kit/core/src/components/", () => {
  const files = readdirSync(dir).filter((name) => name.endsWith(".ts"));
  expect(files.length).toBeGreaterThan(10);
  for (const name of files) {
    const source = readFileSync(join(dir, name), "utf8");
    for (const banned of ["Math.random", "Date.now", "new Date", "document.", "window.", "node:"]) {
      expect(source.includes(banned), `${name} mentions ${banned}`).toBe(false);
    }
  }
});
