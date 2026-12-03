import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { decode as decodeJpeg } from "jpeg-js";
import { encode as encodePng } from "fast-png";
import { STORIES } from "../src/data/index.js";
import { PICTURES } from "../src/data/pictures.js";
import { MAX_INK_SHARE_58, PLATE_58_THICKNESS, PLATE_58_LIGHTEN, PLATE_58_PERIOD, PLATE_WIDTHS, makePlate, type Dots, type Grey, type Plate, type PlateWidth } from "../src/picture-plate.js";
import { PLATE_TREATMENTS_58 } from "../src/plate-treatments.js";
import { checkPictures, type PictureRecord } from "../src/pictures.js";

// `pnpm stories:pictures`. The one place that uses the network for pictures. It downloads each picture that passes the
// check into `story-library/.cache/pictures/` (ignored by git), turns it into a plate for each paper width and writes the
// plates to `story-library/pictures/`, which is committed. A picture that fails is reported and skipped.

const ROOT = resolve(import.meta.dirname, "..");
const CACHE = resolve(ROOT, ".cache/pictures");
export const PICTURE_DIR = resolve(ROOT, "pictures");
const AGENT = "Tickertape picture builder (hackathon project; reads public domain pictures once, then caches them)";

function writeAtomically(file: string, bytes: Uint8Array | string): void {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.tmp-${process.pid}`;
  writeFileSync(temporary, bytes);
  renameSync(temporary, file);
}

async function download(record: PictureRecord): Promise<Uint8Array> {
  const file = resolve(CACHE, `${record.id}.jpg`);
  if (existsSync(file)) return readFileSync(file);
  const response = await fetch(record.fileUrl, { headers: { "user-agent": AGENT } });
  if (!response.ok) throw new Error(`${record.fileUrl} answered ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  writeAtomically(file, bytes);
  return bytes;
}

function toGrey(bytes: Uint8Array): Grey {
  const image = decodeJpeg(bytes, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 60, maxMemoryUsageInMB: 1024 });
  const luma = new Uint8Array(image.width * image.height);
  for (let i = 0; i < luma.length; i += 1) {
    const r = image.data[i * 4]!;
    const g = image.data[i * 4 + 1]!;
    const b = image.data[i * 4 + 2]!;
    luma[i] = Math.floor((299 * r + 587 * g + 114 * b + 500) / 1000);
  }
  return { width: image.width, height: image.height, luma };
}

/** A 1-bit greyscale PNG: 0 is black (ink) and 1 is white (paper). */
export function pngOfDots(dots: Dots): Uint8Array {
  const rowBytes = Math.ceil(dots.width / 8);
  const data = new Uint8Array(rowBytes * dots.height).fill(0xff);
  for (let y = 0; y < dots.height; y += 1) {
    for (let x = 0; x < dots.width; x += 1) {
      if (dots.ink[y * dots.width + x] === 1) data[y * rowBytes + (x >> 3)]! &= ~(0x80 >> (x & 7));
    }
  }
  return encodePng({ width: dots.width, height: dots.height, data, depth: 1, channels: 1 });
}

interface Entry {
  id: string;
  caption: string;
  plates: Record<string, { width: number; height: number; inkShare: number; lightened: number; inkLimitMet: boolean }>;
}

const summary = (plate: Plate) => ({
  width: plate.dots.width,
  height: plate.dots.height,
  inkShare: Math.round(plate.inkShare * 10000) / 10000,
  lightened: plate.lightened,
  inkLimitMet: plate.inkLimitMet,
});

const check = checkPictures(PICTURES, new Set(STORIES.map((s) => s.id)));
for (const problem of check.problems) console.log(problem);
for (const failed of check.failed) console.log(`No picture: ${failed.id}: ${failed.problems.join(", ")}`);

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const entries: Entry[] = [];
const errors: string[] = [];
for (const record of check.usable) {
  if (only.length > 0 && !only.includes(record.id)) continue;
  try {
    const grey = toGrey(await download(record));
    const entry: Entry = { id: record.id, caption: `${record.artist}, ${record.firstPublished}`, plates: {} };
    for (const mm of Object.keys(PLATE_WIDTHS) as unknown as PlateWidth[]) {
      const own = PLATE_TREATMENTS_58[record.id];
      // 58 mm only: lighter and more open than the plain conversion (spec real-paper). 80 mm is made as before.
      const plate = makePlate(grey, PLATE_WIDTHS[mm], Number(mm) === 58 ? { ...own, lighten: (own?.lighten ?? 0) + PLATE_58_LIGHTEN, period: PLATE_58_PERIOD, maxInk: MAX_INK_SHARE_58, maxThickness: PLATE_58_THICKNESS } : undefined);
      writeAtomically(resolve(PICTURE_DIR, `${record.id}.${mm}.png`), pngOfDots(plate.dots));
      entry.plates[String(mm)] = summary(plate);
    }
    entries.push(entry);
    const w = entry.plates["80"]!;
    const n = entry.plates["58"]!;
    console.log(`${record.id}: 80 mm ink ${(w.inkShare * 100).toFixed(1)}% lightened ${w.lightened}, 58 mm ink ${(n.inkShare * 100).toFixed(1)}% lightened ${n.lightened}`);
  } catch (error) {
    errors.push(`${record.id}: ${error instanceof Error ? error.message : String(error)}`);
    console.log(`Failed: ${record.id}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (only.length === 0) {
  const report = {
    note: "Written by pnpm stories:pictures. Do not edit by hand.",
    pictures: entries.sort((a, b) => a.id.localeCompare(b.id)),
    failedCheck: check.failed,
    failedBuild: errors,
  };
  writeAtomically(resolve(PICTURE_DIR, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
}
process.exitCode = errors.length > 0 ? 1 : 0;
