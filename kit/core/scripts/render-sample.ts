// Writes PNGs of the sample receipt at 58 mm and 80 mm, in Node, with no browser.
// Run from the repo root: pnpm sample:raster
// Set SAMPLE_OUT_DIR to write somewhere other than kit/core/out/raster/.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { layout } from "../src/layout/layout.js";
import { getDriver } from "../src/raster/drivers.js";
import { PROFILE_58MM, PROFILE_80MM, validateDeviceProfile, type DeviceProfile } from "../src/raster/profile.js";
import { render } from "../src/raster/render.js";
import { sampleDocument } from "./sample-document.js";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env["SAMPLE_OUT_DIR"] ?? join(here, "..", "out", "raster");

function stop(message: string): never {
  console.error(`sample:raster failed: ${message}`);
  process.exit(1);
}

const targets: { file: string; device: DeviceProfile }[] = [
  { file: "receipt-58mm.png", device: PROFILE_58MM },
  { file: "receipt-80mm.png", device: PROFILE_80MM },
];

try {
  mkdirSync(outDir, { recursive: true });
} catch (error) {
  stop(`the folder ${outDir} cannot be made (${error instanceof Error ? error.message : "unknown error"}).`);
}

for (const { file, device } of targets) {
  const checked = validateDeviceProfile(device);
  if (!checked.ok) stop(checked.error.message);
  const laid = layout(sampleDocument, device.printer);
  if (!laid.ok) stop(`${file}: layout failed on ${laid.field}: ${laid.message}`);
  const drawn = render(laid.page, device.printer);
  if (!drawn.ok) stop(`${file}: ${drawn.error.message}`);
  const driver = getDriver(device.driver);
  if (!driver.ok) stop(driver.error.message);
  const encoded = driver.driver.encode({ receipts: [drawn.bitmap] }, checked.profile);
  if (!encoded.ok) stop(`${file}: ${encoded.error.message}`);
  const path = join(outDir, file);
  try {
    writeFileSync(path, encoded.outputs[0]!);
  } catch (error) {
    stop(`${path} cannot be written (${error instanceof Error ? error.message : "unknown error"}).`);
  }
  console.log(`${path}  ${drawn.bitmap.width} x ${drawn.bitmap.height} dots`);
}
