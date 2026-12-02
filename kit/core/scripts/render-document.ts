// Turns a receipt document (a JSON file) into PNG pictures at 58 mm and 80 mm, in Node, with no browser.
// Run from the repo root: pnpm receipt:preview <file> [outDir]
// outDir defaults to kit/core/out/preview/. The document may use the kit's pieces (masthead, field and so on).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { componentParts, everydaySkin } from "../src/components/index.js";
import { contextFor } from "../src/components/context.js";
import { expand } from "../src/expand.js";
import { layout } from "../src/layout/layout.js";
import { standardRegistry } from "../src/parts/index.js";
import { getDriver } from "../src/raster/drivers.js";
import { PROFILE_58MM, PROFILE_80MM, validateDeviceProfile, type DeviceProfile } from "../src/raster/profile.js";
import { render } from "../src/raster/render.js";
import { validate } from "../src/validate/index.js";
import type { ValidationError } from "../src/result.js";
import type { ReceiptDocument } from "../src/types.js";

export type PreviewResult =
  | { ok: true; pictures: { file: string; png: Uint8Array; width: number; height: number }[] }
  | { ok: false; message: string };

const TARGETS: { file: string; label: string; device: DeviceProfile }[] = [
  { file: "receipt-58mm.png", label: "58 mm", device: PROFILE_58MM },
  { file: "receipt-80mm.png", label: "80 mm", device: PROFILE_80MM },
];

const fix = "Fix the document and run the command again.";

function describeErrors(errors: readonly ValidationError[]): string {
  return errors
    .slice(0, 5)
    .map((error) => `${error.path.length === 0 ? "document" : error.path.join(".")}: ${error.message}`)
    .join(" ");
}

/** Expands, validates, lays out and draws a document given as JSON text. Never throws. */
export function previewDocument(text: string): PreviewResult {
  try {
    let document: unknown;
    try {
      document = JSON.parse(text);
    } catch {
      return { ok: false, message: `The text is not valid JSON. ${fix}` };
    }
    const pictures: { file: string; png: Uint8Array; width: number; height: number }[] = [];
    for (const { file, label, device } of TARGETS) {
      const checked = validateDeviceProfile(device);
      if (!checked.ok) return { ok: false, message: checked.error.message };
      const context = contextFor(device.printer);
      if (!context.ok) return { ok: false, message: `The ${label} printer profile is not usable: ${context.message}` };
      const expanded = expand(document, componentParts(everydaySkin), standardRegistry, undefined, context.context);
      if (!expanded.ok) return { ok: false, message: `The document is not valid. ${describeErrors(expanded.errors)} ${fix}` };
      const valid = validate(expanded.document, standardRegistry);
      if (!valid.ok) return { ok: false, message: `The document is not valid. ${describeErrors(valid.errors)} ${fix}` };
      const laid = layout(valid.document as unknown as ReceiptDocument, device.printer);
      if (!laid.ok) return { ok: false, message: `The document does not fit at ${label}: ${laid.field}: ${laid.message} ${fix}` };
      const drawn = render(laid.page, device.printer);
      if (!drawn.ok) return { ok: false, message: `The document could not be drawn at ${label}: ${drawn.error.message}` };
      const driver = getDriver(device.driver);
      if (!driver.ok) return { ok: false, message: driver.error.message };
      const encoded = driver.driver.encode({ receipts: [drawn.bitmap] }, checked.profile);
      if (!encoded.ok) return { ok: false, message: `The picture at ${label} could not be made: ${encoded.error.message}` };
      pictures.push({ file, png: encoded.outputs[0]!, width: drawn.bitmap.width, height: drawn.bitmap.height });
    }
    return { ok: true, pictures };
  } catch (error) {
    return { ok: false, message: `The document could not be previewed (${error instanceof Error ? error.message : "unknown error"}). ${fix}` };
  }
}

function stop(message: string): never {
  console.error(`receipt:preview failed: ${message}`);
  process.exit(1);
}

function main(): void {
  const [file, out] = process.argv.slice(2);
  if (file === undefined) stop("no file was given. Run: pnpm receipt:preview <file> [outDir]");
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = resolve(out ?? join(here, "..", "out", "preview"));
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    stop(`the file ${file} cannot be read. Check the path and run the command again.`);
  }
  const result = previewDocument(text);
  if (!result.ok) stop(result.message);
  try {
    mkdirSync(outDir, { recursive: true });
    for (const picture of result.pictures) {
      const path = join(outDir, picture.file);
      writeFileSync(path, picture.png);
      console.log(`${path}  ${picture.width} x ${picture.height} dots`);
    }
  } catch (error) {
    stop(`the pictures cannot be written to ${outDir} (${error instanceof Error ? error.message : "unknown error"}).`);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
