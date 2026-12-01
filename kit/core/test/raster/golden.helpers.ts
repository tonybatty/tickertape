import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { diffBitmaps, type Bitmap } from "../../src/raster/bitmap.js";
import { pngDriver } from "../../src/raster/png.js";
import { PROFILE_58MM, validateDeviceProfile } from "../../src/raster/profile.js";

export const GOLDEN_DIR = join(dirname(fileURLToPath(import.meta.url)), "golden");

const png = (() => {
  const checked = validateDeviceProfile(PROFILE_58MM);
  if (!checked.ok) throw new Error(checked.error.message);
  return checked.profile;
})();

export type GoldenCheck = { ok: true; wrote?: boolean } | { ok: false; message: string };

/**
 * Compares a Bitmap with `<dir>/<name>.png` dot for dot. The file is written, or replaced, only
 * when `update` is exactly "1". With a missing file and no update it fails naming the file.
 */
export function checkGolden(name: string, bitmap: Bitmap, dir = GOLDEN_DIR, update = process.env["UPDATE_GOLDEN"]): GoldenCheck {
  const file = join(dir, `${name}.png`);
  if (update === "1") {
    const encoded = pngDriver.encode({ receipts: [bitmap] }, png);
    if (!encoded.ok) return { ok: false, message: `Could not write ${file}: ${encoded.error.message}` };
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, encoded.outputs[0]!);
    return { ok: true, wrote: true };
  }
  if (!existsSync(file)) {
    return { ok: false, message: `The golden image ${file} is missing. Run once with UPDATE_GOLDEN=1 to create it, then check it by eye.` };
  }
  const decoded = pngDriver.decode(readFileSync(file), png);
  if (!decoded.ok) return { ok: false, message: `The golden image ${file} cannot be read: ${decoded.error.message}` };
  const diff = diffBitmaps(decoded.receipts[0]!.bitmap, bitmap);
  if (diff.equal) return { ok: true };
  if (diff.sizes) {
    return { ok: false, message: `${name}: the golden image is ${diff.sizes.a.join(" by ")} dots, but the render is ${diff.sizes.b.join(" by ")}.` };
  }
  return { ok: false, message: `${name}: ${diff.differing} dots differ from the golden image, the first at ${diff.first!.x},${diff.first!.y}.` };
}

export function expectGolden(name: string, bitmap: Bitmap): void {
  const result = checkGolden(name, bitmap);
  if (!result.ok) throw new Error(result.message);
}
