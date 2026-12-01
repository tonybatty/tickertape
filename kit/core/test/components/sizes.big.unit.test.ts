import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { bigStubColumns, STUB_DOTS } from "../../src/components/sizes.js";
import { metrics } from "../../src/layout/metrics.js";

const context = (cellWidth: number) => ({ contentWidth: 384, cellWidth, lineHeight: 24, dotsPerMm: 8, columns: Math.floor(384 / cellWidth) });

// Requirement 6.3: the big stub's column count comes from `metrics` with a scale, and nowhere else.
it("bigStubColumns equals metrics(STUB_DOTS, font, 2).columns, and is 16 on the body face", () => {
  for (const cellWidth of [8, 12, 16]) {
    const font = { characters: new Set<string>(), cellWidth, lineHeight: 24 };
    expect(bigStubColumns(context(cellWidth))).toBe(metrics(STUB_DOTS, font, 2).columns);
  }
  expect(bigStubColumns(context(12))).toBe(16);
});

it("stub.ts and sizes.ts never divide STUB_DOTS themselves", () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "components");
  for (const name of ["stub.ts", "sizes.ts"]) {
    const source = readFileSync(join(dir, name), "utf8");
    expect(source.includes("STUB_DOTS /"), name).toBe(false);
    expect(source.includes("Math.floor(STUB_DOTS"), name).toBe(false);
  }
});
