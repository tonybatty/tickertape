import { readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { encode } from "fast-png";
import { readPlate } from "./plate-metrics.js";

// `node --import ./kit/core/scripts/register.mjs story-library/scripts/contact-sheet.ts <plates folder> <out.png> [58|80]`.
// Puts every plate of one width on one sheet, five across, so a person can look at all of them at once. Reads and writes files only.
const [dir = resolve(import.meta.dirname, "../pictures"), out = "contact-sheet.png", mm = "58"] = process.argv.slice(2);
const names = readdirSync(dir).filter((n) => n.endsWith(`.${mm}.png`)).sort();
const plates = names.map((n) => readPlate(resolve(dir, n)));
const COLUMNS = 5;
const GAP = 12;
const cellW = Math.max(...plates.map((p) => p.width)) + GAP;
const cellH = Math.max(...plates.map((p) => p.height)) + GAP;
const rows = Math.ceil(plates.length / COLUMNS);
const width = COLUMNS * cellW + GAP;
const height = rows * cellH + GAP;
const data = new Uint8Array(width * height).fill(255);
plates.forEach((plate, i) => {
  const ox = GAP + (i % COLUMNS) * cellW;
  const oy = GAP + Math.floor(i / COLUMNS) * cellH;
  for (let y = 0; y < plate.height; y += 1) for (let x = 0; x < plate.width; x += 1) if (plate.ink[y * plate.width + x] === 1) data[(oy + y) * width + ox + x] = 0;
});
mkdirSync(dirname(resolve(out)), { recursive: true });
writeFileSync(resolve(out), encode({ width, height, data, depth: 8, channels: 1 }));
console.log(`${names.length} plates at ${mm} mm on ${out}`);
