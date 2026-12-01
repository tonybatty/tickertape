import qrcode from "qrcode-generator";
import { QR_CAPACITY_L, qrVersionFor } from "../layout/qr.js";
import type { PlacedItem } from "../layout/types.js";
import { setDot, type Bitmap } from "./bitmap.js";
import { fail, type Failure } from "./error.js";

// The QR_Drawer (raster-encoding, Requirement 6). Layout already chose the version and the
// module size. This draws the code at exactly that size, or says why it cannot.

// The library encodes a string as Latin-1 unless told otherwise. It keeps one converter for
// every code, so it is set once here, to UTF-8. A test reads non-ASCII text back to check it.
const utf8 = new TextEncoder();
qrcode.stringToBytes = (text: string): number[] => Array.from(utf8.encode(text));

export const QR_MAX_BYTES = QR_CAPACITY_L[QR_CAPACITY_L.length - 1]!;
const QUIET_MODULES = 4;

export function drawQrItem(target: Bitmap, item: PlacedItem): { ok: true } | Failure {
  const { data, modules, moduleDots } = item;
  const offsetY = item.offsetY ?? 0;
  if (data === undefined || modules === undefined || moduleDots === undefined) {
    return fail("qr-size-mismatch", "The QR item is missing its data, modules or moduleDots.");
  }
  const version = (modules - 17) / 4;
  if (!Number.isInteger(version) || version < 1 || version > 40) {
    return fail("qr-size-mismatch", `A QR code of ${modules} modules is not a version from 1 to 40 (17 + 4 * version).`);
  }
  if (!Number.isInteger(moduleDots) || moduleDots < 1) {
    return fail("qr-size-mismatch", `The QR module size ${moduleDots} is not a whole number of dots of 1 or more.`);
  }
  const side = (modules + 2 * QUIET_MODULES) * moduleDots;
  if (item.width !== side) {
    return fail("qr-size-mismatch", `The QR item is ${item.width} dots wide, but ${modules} modules at ${moduleDots} dots with a quiet zone need ${side}.`);
  }
  if (offsetY < 0 || offsetY + item.height > side) {
    return fail("qr-size-mismatch", `The QR item asks for rows ${offsetY} to ${offsetY + item.height} of a code ${side} rows tall.`);
  }

  const bytes = utf8.encode(data).length;
  if (bytes > QR_MAX_BYTES) {
    return fail("qr-too-much-data", `The QR data is ${bytes} bytes, but the most a QR code can hold at level L is ${QR_MAX_BYTES}.`);
  }
  const smallest = qrVersionFor(bytes);
  if (smallest === undefined || smallest > version) {
    return fail(
      "qr-too-much-data",
      `The QR data is ${bytes} bytes, but a version ${version} code holds ${QR_CAPACITY_L[version - 1]} at level L, and ${bytes} needs version ${smallest}.`,
    );
  }

  let code: ReturnType<typeof qrcode>;
  try {
    code = qrcode(version as Parameters<typeof qrcode>[0], "L");
    code.addData(data, "Byte");
    code.make();
  } catch (error) {
    return fail("qr-too-much-data", `The QR code could not be made (${error instanceof Error ? error.message : "unknown error"}).`);
  }
  if (code.getModuleCount() !== modules) {
    return fail("qr-size-mismatch", `The library made a code of ${code.getModuleCount()} modules, not ${modules}.`);
  }

  for (let y = 0; y < item.height; y++) {
    const row = Math.floor((offsetY + y) / moduleDots) - QUIET_MODULES;
    if (row < 0 || row >= modules) continue;
    for (let x = 0; x < item.width; x++) {
      const column = Math.floor(x / moduleDots) - QUIET_MODULES;
      if (column >= 0 && column < modules && code.isDark(row, column)) setDot(target, item.x + x, item.y + y, true);
    }
  }
  return { ok: true };
}
