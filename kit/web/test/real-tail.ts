import { escposDriver, type Bitmap, type ReceiptDocument } from "@tickertape/core";
import { expect } from "vitest";
import { toEscposProfile, type WebDeviceProfile } from "../src/index.js";
import { usePrinting } from "../src/vue/index.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec } from "./fake-usb.js";
import { createMemorySurface } from "./memory-surface.js";

// Shared by the feed-30 checks of the three pages: print a document over the fake USB transport, then read the
// tail of the bytes. A fake proves the bytes, not the knife. A real print on the printer is the final proof.

/** 30 mm at 8 dots per mm (spec feed-30, Requirement 1). */
export const MIN_TAIL_DOTS = 240;

export const MUNBYN: FakeDeviceSpec = { vendorId: 0x0fe6, productId: 0x811e, interfaceClass: 7, known: true, manufacturerName: "MUNBYN", productName: "ITPP047" };
export const UNKNOWN: FakeDeviceSpec = { vendorId: 0x1234, productId: 0x5678, interfaceClass: 7, known: true, productName: "Thermal printer" };

export type Way = "munbyn" | "asked-58" | "asked-80" | "now";

/** The printer paths of the pages: a known MUNBYN, a printer the visitor answers the paper question for, and print=now. */
export const WAYS: readonly Way[] = ["munbyn", "asked-58", "asked-80", "now"];

export interface Printed {
  bytes: Uint8Array;
  profile: WebDeviceProfile;
}

/** One print by `way`. `makeDocument` is given the profile in force at the print, as the apps do. */
export async function printOver(base: WebDeviceProfile, way: Way, makeDocument: (profile: WebDeviceProfile) => ReceiptDocument): Promise<Printed> {
  const clock = createFakeClock();
  const fake = createFakeUsb({ devices: [way === "munbyn" ? MUNBYN : UNKNOWN], chooser: "pick-first", claim: "ok", clock });
  let current: () => WebDeviceProfile = () => base;
  const printing = usePrinting({
    document: () => makeDocument(current()),
    profile: base,
    appName: "feed-30",
    env: { usb: fake.usb, isSecureContext: true },
    surface: () => createMemorySurface(),
    clock,
  });
  current = () => printing.profile.value;
  if (way === "now") {
    expect((await printing.printNow()).kind).toBe("done");
  } else {
    await printing.connect();
    if (way !== "munbyn") printing.choosePaper(way === "asked-58" ? 58 : 80);
    expect((await printing.print()).kind).toBe("done");
  }
  return { bytes: fake.received(), profile: printing.profile.value };
}

export interface Tail {
  bitmap: Bitmap;
  feedDots: number;
  lastInkRow: number;
}

/**
 * The bytes end with the last printed raster line, then at least 30 mm of feed in `ESC J` steps, then one cut, and
 * nothing after the cut. Returns the decoded rows so a page can check what the last ink belongs to.
 */
export function readTail(printed: Printed): Tail {
  const { bytes } = printed;
  const device = toEscposProfile(printed.profile);
  if (!device.ok) throw new Error(device.error.message);
  const decoded = escposDriver.decode(bytes, device.profile);
  if (!decoded.ok) throw new Error(decoded.error.message);
  expect(decoded.receipts, "one receipt, so nothing is printed after the cut").toHaveLength(1);
  const receipt = decoded.receipts[0]!;
  expect(receipt.ended).toBe("cut");
  expect(receipt.feedDots ?? 0).toBeGreaterThanOrEqual(MIN_TAIL_DOTS);
  expect([...bytes.slice(-3)]).toEqual([0x1d, 0x56, 0x00]);

  // Walk back over the ESC J steps; each is at most 255 dots and together they are the whole feed.
  let end = bytes.length - 3;
  let fed = 0;
  while (end >= 3 && bytes[end - 3] === 0x1b && bytes[end - 2] === 0x4a && fed < (receipt.feedDots ?? 0)) {
    fed += bytes[end - 1]!;
    end -= 3;
  }
  expect(fed).toBe(receipt.feedDots);

  // The bytes just before the feed are the last row of the bitmap.
  const bitmap = receipt.bitmap;
  const stride = bitmap.width / 8;
  const lastRow = bitmap.data.slice((bitmap.height - 1) * stride, bitmap.height * stride);
  expect([...bytes.slice(end - stride, end)]).toEqual([...lastRow]);

  let lastInkRow = -1;
  for (let y = bitmap.height - 1; y >= 0 && lastInkRow < 0; y--) {
    for (let i = 0; i < stride; i++) if (bitmap.data[y * stride + i] !== 0) lastInkRow = y;
  }
  return { bitmap, feedDots: fed, lastInkRow };
}
