// Writes a .woff2 beside each .ttf under kit/web/src/fonts/ (spec font-loading, requirement 1.2).
// Run from the repo root: node kit/web/scripts/make-woff2.mjs
// The SIL Open Font Licence allows the conversion. The .ttf files stay: the receipt outline generator reads them.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import wawoff2 from "wawoff2";

const root = fileURLToPath(new URL("../src/fonts/", import.meta.url));
for (const dir of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  for (const file of readdirSync(join(root, dir.name)).filter((f) => f.endsWith(".ttf"))) {
    const out = join(root, dir.name, file.replace(/\.ttf$/, ".woff2"));
    const data = await wawoff2.compress(readFileSync(join(root, dir.name, file)));
    writeFileSync(out, data);
    console.log(`${out}: ${data.length} bytes`);
  }
}
