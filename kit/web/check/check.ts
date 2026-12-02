import {
  CURRENT_VERSION,
  PROFILE_80MM,
  blit,
  createBitmap,
  escposDriver,
  fillRect,
  layout,
  render,
  type Bitmap,
  type ReceiptDocument,
} from "@tickertape/core";
import {
  MUNBYN_ITPP047,
  createUsbTransport,
  splitChunks,
  toEscposProfile,
  withPrintWidth,
  type FailureReason,
  type Result,
  type UsbAlternateLike,
  type UsbDeviceLike,
  type UsbLike,
  type WebDeviceProfile,
} from "@tickertape/web";

// The decisions of the printer check page (printer-check). It holds no DOM access. The page in
// `main.ts` gives it `navigator.usb` and shows what it returns. Nothing here has run on a real
// printer until Tony runs it.

export type CheckKind = "ruler" | "full-cut" | "partial-cut";

/** Dots between two marks of the ruler (Requirement 3.1). */
export const RULER_STEP = 32;
/** Rows of the ruler that carry the marks and the text, before the blank rows at the end. */
export const RULER_INK_ROWS = 180;
/** A row that is inside every mark and inside nothing else (Property 1). */
export const RULER_TICK_ROW = 12;
/** A row inside the frame, away from its top and bottom lines. */
export const RULER_FRAME_ROW = 160;
const FRAME_TOP = 140;
/**
 * Blank rows after every test slip. The cutter sits a few millimetres after the print head, so a
 * slip that ended on its last ink row would be cut through its last line. 64 rows is 8 mm, an
 * estimate. The record says how far the real cut was from the frame.
 */
export const CUT_PAD_ROWS = 64;

/** `32, 64, ...` up to the largest multiple of 32 that is at most `width` (Requirement 3.2). */
export function rulerMarks(width: number): number[] {
  const marks: number[] = [];
  for (let n = RULER_STEP; n <= width; n += RULER_STEP) marks.push(n);
  return marks;
}

const textCache = new Map<string, Bitmap>();

/**
 * The text drawn by the kit's own `layout` and `render`, left aligned in a 576 dot row. `drawText`
 * needs a font Face that the core does not export, so text goes through the same path as a receipt.
 */
function textBitmap(text: string): Bitmap {
  const held = textCache.get(text);
  if (held !== undefined) return held;
  const document: ReceiptDocument = { version: CURRENT_VERSION, parts: [{ name: "textLine", text: [{ text, bold: false }] }] };
  const laid = layout(document, PROFILE_80MM.printer);
  if (!laid.ok) throw new Error(`The check text "${text}" did not lay out: ${laid.message}`);
  const drawn = render(laid.page, PROFILE_80MM.printer);
  if (!drawn.ok) throw new Error(`The check text "${text}" did not draw: ${drawn.error.message}`);
  textCache.set(text, drawn.bitmap);
  return drawn.bitmap;
}

const CELL = 12;

/** The ruler (Requirement 3). `width` is the print head width in dots. */
export function rulerBitmap(width: number): Bitmap {
  const bitmap = createBitmap(width, RULER_INK_ROWS + CUT_PAD_ROWS);
  const marks = rulerMarks(width);
  for (const [index, n] of marks.entries()) {
    const odd = (index + 1) % 2 === 1;
    // Odd marks are shorter and their numbers sit on the upper row, so that three digits (36 dots) fit.
    fillRect(bitmap, n - 2, odd ? 10 : 0, 2, odd ? 14 : 24, true);
    const label = String(n);
    blit(bitmap, textBitmap(label), n - label.length * CELL, odd ? 28 : 52);
  }
  fillRect(bitmap, 0, 24, width, 1, true);
  blit(bitmap, textBitmap(`RULER ${width} DOTS SENT`), 0, 84);
  blit(bitmap, textBitmap("LAST NUMBER YOU CAN READ = WIDTH"), 0, 110);
  frame(bitmap, 0, FRAME_TOP, width, RULER_INK_ROWS - FRAME_TOP);
  return bitmap;
}

/** A 2 dot frame with its sides on the first and last dots of the row (Requirement 3.5). */
function frame(bitmap: Bitmap, x: number, y: number, w: number, h: number): void {
  fillRect(bitmap, x, y, w, 2, true);
  fillRect(bitmap, x, y + h - 2, w, 2, true);
  fillRect(bitmap, x, y, 2, h, true);
  fillRect(bitmap, x + w - 2, y, 2, h, true);
}

/** Rows of a slip: the frame and its lines, then the blank rows for the cutter. */
export function slipHeight(lines: readonly string[]): number {
  return 16 + lines.length * 28 + 12 + CUT_PAD_ROWS;
}

/** A slip: a frame, lines of text, and blank rows for the cutter. */
function slipBitmap(width: number, lines: readonly string[]): Bitmap {
  const inkRows = slipHeight(lines) - CUT_PAD_ROWS;
  const bitmap = createBitmap(width, slipHeight(lines));
  frame(bitmap, 0, 0, width, inkRows);
  for (const [index, line] of lines.entries()) blit(bitmap, textBitmap(line), 12, 14 + index * 28);
  return bitmap;
}

function stack(top: Bitmap, bottom: Bitmap): Bitmap {
  const joined = createBitmap(top.width, top.height + bottom.height);
  blit(joined, top, 0, 0);
  blit(joined, bottom, 0, top.height);
  return joined;
}

export const FULL_CUT_LINES = ["FULL CUT TEST", "COMMAND GS V 0", "THE SLIP SHOULD COME OFF", "WITH NO POINT LEFT"] as const;
export const PARTIAL_SLIP_A = ["PARTIAL CUT TEST, SLIP A", "CUT BELOW IS GS V 66 0", "A AND B JOIN AT ONE POINT"] as const;
export const PARTIAL_SLIP_B = ["SLIP B", "END CUT IS GS V 1", "ONE POINT STAYS UNCUT"] as const;

/** The core error shape, written out because the kit does not export its `webFail`. */
function failed(message: string): { ok: false; error: { code: "invalid-profile"; message: string } } {
  return { ok: false, error: { code: "invalid-profile", message } };
}

/**
 * MUNBYN_ITPP047 at `width` dots. A partial cut test uses a copy with `cutter` set to `partial`,
 * and never changes the exported profile (Requirement 4.4).
 */
export function checkProfile(kind: CheckKind, width: number): Result<{ profile: WebDeviceProfile }> {
  const sized = withPrintWidth(MUNBYN_ITPP047, width);
  if (!sized.ok) return sized;
  return { ok: true, profile: kind === "partial-cut" ? { ...sized.profile, cutter: "partial" } : sized.profile };
}

/** The ESC/POS bytes of one check. Never throws. */
export function buildCheckBytes(kind: CheckKind, width: number): Result<{ bytes: Uint8Array }> {
  try {
    const made = checkProfile(kind, width);
    if (!made.ok) return made;
    const device = toEscposProfile(made.profile);
    if (!device.ok) return device;
    let receipt: Bitmap;
    let cuts: number[] = [];
    if (kind === "ruler") receipt = rulerBitmap(width);
    else if (kind === "full-cut") receipt = slipBitmap(width, FULL_CUT_LINES);
    else {
      const first = slipBitmap(width, PARTIAL_SLIP_A);
      receipt = stack(first, slipBitmap(width, PARTIAL_SLIP_B));
      cuts = [first.height];
    }
    const encoded = escposDriver.encode({ receipts: [receipt], cuts: [cuts] }, device.profile);
    if (!encoded.ok) return failed(encoded.error.message);
    return { ok: true, bytes: encoded.outputs[0]! };
  } catch (error) {
    return failed(error instanceof Error ? error.message : "The check could not be built.");
  }
}

// The report (Requirement 1)

const NOT_GIVEN = "not given";

export interface EndpointReport {
  number: number;
  direction: string;
  type: string;
  packetSize: string;
}
export interface InterfaceReport {
  number: number;
  setting: string;
  classCode: string;
  subclass: string;
  protocol: string;
  endpoints: EndpointReport[];
}
export interface ConfigurationReport {
  value: number;
  selected: boolean;
  interfaces: InterfaceReport[];
}
export interface DeviceReport {
  vendorId: string;
  productId: string;
  manufacturer: string;
  product: string;
  configurations: ConfigurationReport[];
}

const hex = (value: number, digits: number): string => `0x${value.toString(16).padStart(digits, "0")}`;
const optionalHex = (value: number | undefined): string => (typeof value === "number" ? hex(value, 2) : NOT_GIVEN);
const optionalText = (value: string | undefined): string => (typeof value === "string" && value.trim() !== "" ? value : NOT_GIVEN);

const CLASS_NAMES: Readonly<Record<number, string>> = {
  0x01: "audio",
  0x03: "HID",
  0x07: "printer",
  0x08: "mass storage",
  0x0e: "video",
  0xff: "vendor specific",
};

function classText(code: number): string {
  const name = CLASS_NAMES[code];
  return name === undefined ? hex(code, 2) : `${hex(code, 2)} (${name})`;
}

function interfaceReports(number: number, alternates: readonly UsbAlternateLike[]): InterfaceReport[] {
  return alternates.map((alt) => ({
    number,
    setting: typeof alt.alternateSetting === "number" ? String(alt.alternateSetting) : NOT_GIVEN,
    classCode: classText(alt.interfaceClass),
    subclass: optionalHex(alt.interfaceSubclass),
    protocol: optionalHex(alt.interfaceProtocol),
    endpoints: alt.endpoints.map((e) => ({
      number: e.endpointNumber,
      direction: e.direction,
      type: e.type,
      packetSize: typeof e.packetSize === "number" ? String(e.packetSize) : NOT_GIVEN,
    })),
  }));
}

export function describeDevice(device: UsbDeviceLike): DeviceReport {
  const selected = device.configuration?.configurationValue;
  return {
    vendorId: hex(device.vendorId, 4),
    productId: hex(device.productId, 4),
    manufacturer: optionalText(device.manufacturerName),
    product: optionalText(device.productName),
    configurations: device.configurations.map((c) => ({
      value: c.configurationValue,
      selected: c.configurationValue === selected,
      interfaces: c.interfaces.flatMap((i) => interfaceReports(i.interfaceNumber, i.alternates)),
    })),
  };
}

export function reportLines(report: DeviceReport): string[] {
  const lines = [
    `Maker ID: ${report.vendorId}`,
    `Product ID: ${report.productId}`,
    `Maker name: ${report.manufacturer}`,
    `Product name: ${report.product}`,
  ];
  if (report.configurations.length === 0) lines.push("Configurations: none listed");
  for (const c of report.configurations) {
    lines.push(`Configuration ${c.value}${c.selected ? " (selected)" : ""}`);
    if (c.interfaces.length === 0) lines.push("  Interfaces: none listed");
    for (const i of c.interfaces) {
      lines.push(`  Interface ${i.number}, setting ${i.setting}: class ${i.classCode}, subclass ${i.subclass}, protocol ${i.protocol}`);
      if (i.endpoints.length === 0) lines.push("    Endpoints: none listed");
      for (const e of i.endpoints) lines.push(`    Endpoint ${e.number}: ${e.direction}, ${e.type}, packet size ${e.packetSize}`);
    }
  }
  return lines;
}

// Failures (Requirements 2.3 to 2.5)

export type CheckFailure = "no-printer-chosen" | FailureReason;

export const FAILURE_LINES: Readonly<Record<CheckFailure, readonly string[]>> = {
  "no-printer-chosen": [
    "No printer was chosen. This is not a fault.",
    "1. Choose Find the printer to try again.",
    "2. If the list was empty, choose Show all USB devices.",
  ],
  "in-use": [
    "The browser could not take hold of the printer. Something else on this computer is using it.",
    "1. Close any other program or tab that prints to it.",
    "2. Windows: the printer needs the WinUSB driver in place of the Windows one. The checklist says how.",
    "3. Linux: run sudo rmmod usblp, then unplug the printer and plug it in again.",
    "4. Choose Find the printer again.",
  ],
  unplugged: ["The printer went away while the page was sending.", "1. Check the cable and the power.", "2. Choose Find the printer and try again."],
  "write-failed": [
    "The printer did not take the bytes.",
    "1. Switch the printer off and on, and check the paper.",
    "2. Try again. If it fails again, write down which test it was.",
  ],
  "wrong-device": [
    "That device has no place to send print data.",
    "1. Choose Find the printer and pick the printer.",
    "2. If it is not in the list, choose Show all USB devices.",
  ],
  "draw-failed": ["The test pattern could not be drawn. This is a fault in the page.", "1. Write down which test it was."],
};

export type CheckOutcome = { ok: true; bytes: number } | { ok: false; reason: CheckFailure };

/**
 * Sends one check over the kit's USB Transport (Requirement 2.6). `anyDevice` must match the one
 * used to find the device for the report. Never throws.
 */
export async function sendCheck(o: { usb: UsbLike; kind: CheckKind; width: number; anyDevice: boolean }): Promise<CheckOutcome> {
  const built = buildCheckBytes(o.kind, o.width);
  const made = checkProfile(o.kind, o.width);
  if (!built.ok || !made.ok) return { ok: false, reason: "draw-failed" };
  const split = splitChunks(built.bytes, made.profile.web.chunkBytes);
  if (!split.ok) return { ok: false, reason: "draw-failed" };
  const transport = createUsbTransport({ usb: o.usb, profile: made.profile, anyDevice: o.anyDevice });
  try {
    const opened = await transport.open();
    if (!opened.ok) return { ok: false, reason: opened.reason };
    for (const chunk of split.chunks) {
      const sent = await transport.send(chunk);
      if (!sent.ok) return { ok: false, reason: sent.reason };
    }
    return { ok: true, bytes: built.bytes.length };
  } catch {
    return { ok: false, reason: "write-failed" };
  } finally {
    try {
      await transport.close();
    } catch {
      // close never changes the result.
    }
  }
}
