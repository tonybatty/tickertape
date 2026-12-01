// Writes PNGs of every component, at 58 mm and 80 mm, in both skins, in Node, with no browser.
// Run from the repo root: pnpm gallery
// Set GALLERY_OUT_DIR to write somewhere other than kit/core/out/gallery/.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { everydaySkin, halloweenSkin } from "../src/components/index.js";
import { getDriver } from "../src/raster/drivers.js";
import { PROFILE_58MM, PROFILE_80MM, validateDeviceProfile } from "../src/raster/profile.js";
import { renderGallery } from "./gallery-document.js";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env["GALLERY_OUT_DIR"] ?? join(here, "..", "out", "gallery");

function stop(step: string, message: string): never {
  console.error(`gallery failed: ${step}: ${message}`);
  process.exit(1);
}

const targets = [
  { skin: everydaySkin, device: PROFILE_58MM, file: "gallery-everyday-58mm.png" },
  { skin: everydaySkin, device: PROFILE_80MM, file: "gallery-everyday-80mm.png" },
  { skin: halloweenSkin, device: PROFILE_58MM, file: "gallery-halloween-58mm.png" },
  { skin: halloweenSkin, device: PROFILE_80MM, file: "gallery-halloween-80mm.png" },
];

try {
  mkdirSync(outDir, { recursive: true });
} catch (error) {
  stop("folder", `the folder ${outDir} cannot be made (${error instanceof Error ? error.message : "unknown error"}).`);
}

for (const { skin, device, file } of targets) {
  const checked = validateDeviceProfile(device);
  if (!checked.ok) stop("profile", checked.error.message);
  const drawn = renderGallery(skin, device);
  if (!drawn.ok) stop(drawn.step, `${file}: ${drawn.message}`);
  const driver = getDriver(device.driver);
  if (!driver.ok) stop("driver", driver.error.message);
  const encoded = driver.driver.encode({ receipts: [drawn.bitmap] }, checked.profile);
  if (!encoded.ok) stop("encode", `${file}: ${encoded.error.message}`);
  const path = join(outDir, file);
  try {
    writeFileSync(path, encoded.outputs[0]!);
  } catch (error) {
    stop("write", `${path} cannot be written (${error instanceof Error ? error.message : "unknown error"}).`);
  }
  console.log(`${path}  ${drawn.bitmap.width} x ${drawn.bitmap.height} dots`);
}
