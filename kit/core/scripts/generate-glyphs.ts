// Writes the two Glyph_Table files from the Spleen BDF files.
// Run from the repo root: node --import ./kit/core/scripts/register.mjs kit/core/scripts/generate-glyphs.ts
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildTable, FACE_SPECS } from "../src/raster/fonts/build-tables.js";

const fontsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "raster", "fonts");

for (const spec of FACE_SPECS) {
  const built = buildTable(spec, readFileSync(join(fontsDir, "data", spec.bdfFile), "utf8"));
  writeFileSync(join(fontsDir, built.file), built.text);
  console.log(`${built.file}: drawn in code: ${built.drawn.length === 0 ? "none" : built.drawn.join(" ")}`);
}
