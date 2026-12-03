// Draws the site's first (hello) receipt at 58 mm as a PNG file, the way the site makes it.
// Run: node <vite-node> -c vitest.config.ts site/scripts/hello-picture.ts <outDir> <tag>
// (the repo's `@tickertape/deploy` alias is in vitest.config.ts, so plain `node` cannot start this file)
// Writes <outDir>/<tag>-hello-58mm.png.
import { PROFILE_58MM, pngDriver, validateDeviceProfile } from "@tickertape/core";
import { GENERIC_58MM } from "@tickertape/web";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { makeHello } from "../src/hello-receipt";

const [outArg, tag] = process.argv.slice(2);
if (outArg === undefined || tag === undefined) throw new Error("Usage: hello-picture.ts <outDir> <tag>");
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });

const made = makeHello(GENERIC_58MM);
if (!made.ok) throw new Error(`${made.step}: ${made.message}`);
const device = validateDeviceProfile(PROFILE_58MM);
if (!device.ok) throw new Error("profile");
const png = pngDriver.encode({ receipts: [made.bitmap] }, device.profile);
if (!png.ok) throw new Error("png");
const file = `${tag}-hello-58mm.png`;
writeFileSync(join(outDir, file), png.outputs[0]!);
console.log(`${file} ${made.bitmap.width} x ${made.bitmap.height} dots`);
