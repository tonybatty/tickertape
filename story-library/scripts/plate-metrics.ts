import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { decode } from "fast-png";
import { blackBlockShare, blockContrast, darkestBand, inkShareOf, type Dots } from "../src/picture-plate.js";

// `node --import ./kit/core/scripts/register.mjs story-library/scripts/plate-metrics.ts`. Prints the legibility numbers of every
// committed plate, so a person can see which ones are muddy. Reads files only.
const DIR = resolve(import.meta.dirname, "../pictures");
export function readPlate(file: string): Dots {
  const png = decode(readFileSync(file));
  const rowBytes = Math.ceil(png.width / 8);
  const ink = new Uint8Array(png.width * png.height);
  for (let y = 0; y < png.height; y += 1) for (let x = 0; x < png.width; x += 1) ink[y * png.width + x] = (png.data[y * rowBytes + (x >> 3)]! >> (7 - (x & 7))) & 1 ? 0 : 1;
  return { width: png.width, height: png.height, ink };
}
if (import.meta.main) for (const name of readdirSync(DIR).filter((n) => n.endsWith(".png")).sort()) {
  const dots = readPlate(resolve(DIR, name));
  console.log(`${name.replace(".png", "").padEnd(60)} ink ${(inkShareOf(dots) * 100).toFixed(1).padStart(5)}%  band ${darkestBand(dots).toFixed(2)}  black4x4 ${(blackBlockShare(dots) * 100).toFixed(2)}%  contrast ${blockContrast(dots).toFixed(3)}`);
}
