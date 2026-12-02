# Design Document: Printer check

## Overview

The Check_Page is one Vite page in `kit/web/check/`. Its decisions are plain functions in `check/check.ts`. `check/main.ts` is the glue that touches the DOM and `navigator.usb`.

```
Find button   -> findDevice(usb, { anyDevice }) -> describeDevice -> reportLines -> <pre>
Print button  -> buildCheckBytes(kind, width) -> splitChunks -> createUsbTransport -> open, send, close
```

Nothing new is added to the kit. The ruler is one Bitmap drawn with `fillRect`, because layout cannot promise which dot a mark lands on, and the whole point is to count dots.

## Research

1. `findDevice(usb, { anyDevice })` in `kit/web/src/usb-find.ts` already reuses a known device, otherwise asks the chooser once, and returns `wrong-device` when no OUT endpoint exists. The page calls it for the report. `createUsbTransport` calls it again when it opens, and gets the device the browser now allows, so the same `anyDevice` flag must be passed to both.
2. `UsbLike` in `kit/web/src/usb-like.ts` carries class but not subclass, protocol or names. A real `USBAlternateInterface` has `interfaceSubclass` and `interfaceProtocol`, and a real `USBDevice` has `productName` and `manufacturerName`. Adding them as optional fields keeps the Fake_Usb and every test valid under `exactOptionalPropertyTypes`.
3. `encodeEscpos` in `kit/core/src/raster/escpos-encode.ts` writes `ESC @`, bands of `GS v 0`, then `GS V 0` (full) or `GS V 1` (partial) at the end. A row in `Job.cuts` writes `GS V 66 0` (`MID_CUT`) between bands, and is refused unless `printer.partialCut` is true. `toEscposProfile` sets `partialCut` true when `cutter` is `partial`.
4. `withPrintWidth(profile, dots)` gives a copy with `paperWidth` and `printHeadWidth` set to `dots` (384, 512 or 576). A bitmap must be as wide as the print head, so the ruler is drawn at the same `dots`.
5. Epson says raster data past the end of a line is not printed. So a 576 dot ruler on a 512 dot printer may lose its right side. That is the clue the page uses, and it is not confirmed for MUNBYN (`docs/research/munbyn-itpp047-usb.md`).
6. `bodyFont` is a 12 dot wide face, so a three digit number is 36 dots and does not fit in the 32 dots between marks. Numbers go on two rows, odd marks on the upper row and even marks on the lower row, so labels on one row are 64 dots apart.
7. `escposDriver.decode` reads the bytes back into a Bitmap, so a test can look at real dots.

## Ruler layout

Rows, top to bottom, for a Bitmap `width` dots wide. The kit's text is 24 rows tall, with ink in rows 4 to 18 of it.

| Rows | What |
| --- | --- |
| 0 to 23 | Tick band. Mark `n` is a 2 dot wide line on dots `n - 2` and `n - 1`, 24 rows tall for even `n / 32` and 14 rows tall (rows 10 to 23) for odd. Row 12 is in every tick, and nothing else is drawn in rows 0 to 23. |
| 24 | A line across the full width. |
| 28 to 51 | Numbers for odd marks, each ending at the mark's last dot. |
| 52 to 75 | Numbers for even marks, each ending at the mark's last dot. |
| 84 to 107 | `RULER <width> DOTS SENT`. |
| 110 to 133 | `LAST NUMBER YOU CAN READ = WIDTH`. |
| 140 to 179 | A frame: 2 dot sides on dots 0 and 1 and on the last two dots, and a 2 dot top and bottom. |
| 180 to 243 | Blank, so that the cutter does not cut through the frame (an 8 mm estimate). |

Text goes through the kit's `layout` and `render` and is copied in with `blit`, because `drawText` needs a font Face that `@tickertape/core` does not export.

Marks are `32, 64, ..., floor(width / 32) * 32`. The Last_Mark's two dots are the last two dots of the row when `width` is a multiple of 32, which holds for 384, 512 and 576.

## Cut slips

`labelBitmap(width, lines)` draws lines of text in a 2 dot frame. Full cut: one slip, 120 rows. Partial cut: two slips of 120 rows, with the cut after the first. The first slip says "ABOVE THE PARTIAL CUT (GS V 66 0)" and what to look for. The second says "BELOW IT, THEN GS V 1".

## Components and interfaces

In `kit/web/check/check.ts`:

```ts
export type CheckKind = "ruler" | "full-cut" | "partial-cut";
export const RULER_STEP = 32;
export const RULER_ROWS = 160;
export const RULER_TICK_ROW = 12;
export function rulerMarks(width: number): number[];
export function rulerBitmap(width: number): Bitmap;
export function checkProfile(kind: CheckKind, width: number): Result<{ profile: WebDeviceProfile }>;
export function buildCheckBytes(kind: CheckKind, width: number): Result<{ bytes: Uint8Array }>;
export interface DeviceReport { /* maker, product, names, configurations, interfaces, endpoints */ }
export function describeDevice(device: UsbDeviceLike): DeviceReport;
export function reportLines(report: DeviceReport): string[];
export const FAILURE_LINES: Record<"no-printer-chosen" | FailureReason, string[]>;
export type CheckOutcome = { ok: true; bytes: number } | { ok: false; reason: "no-printer-chosen" | FailureReason };
export function sendCheck(o: { usb: UsbLike; kind: CheckKind; width: number; anyDevice: boolean }): Promise<CheckOutcome>;
```

`Result` is the kit's `Result` from `@tickertape/web`. `sendCheck` never throws.

In `kit/web/src/usb-like.ts`, optional fields only: `UsbEndpointLike.packetSize`, `UsbAlternateLike.alternateSetting`, `interfaceSubclass`, `interfaceProtocol`, and `UsbDeviceLike.productName`, `manufacturerName`.

## Correctness Properties

### Property 1: The last mark is the width
For a width of 384, 512 or 576, the dots that carry ink in the tick row of the decoded Ruler are exactly the dots of the marks `32, 64, ..., W`, and the highest ink dot is `W - 1`. With `MUNBYN_ITPP047` at 576 the Last_Mark is 576. With `withPrintWidth(MUNBYN_ITPP047, 512)` it is 512. **Validates: Requirements 3.2, 3.3, 3.4**

### Property 2: Marks are 32 dots apart and numbered
`rulerMarks(W)` is `[32, 64, ...]`, each step 32, with `W / 32` marks, and the tick row of the decoded Bitmap has ink on dots `n - 2` and `n - 1` of every mark and nowhere else. **Validates: Requirements 3.1**

### Property 3: The frame touches both edges
In the decoded Ruler, the first and last dot of the frame rows are ink at every width. **Validates: Requirements 3.5**

### Property 4: The ruler goes through the existing encoder
The bytes of `ruler` start with `ESC @`, decode with `escposDriver.decode` and `MUNBYN_ITPP047` at the same width to a Bitmap equal to `rulerBitmap(W)`, and end with `1D 56 00`. **Validates: Requirements 3.7, 5.1**

### Property 5: The full cut test cuts once, fully
The bytes of `full-cut` end with `1D 56 00` and hold no `1D 56 42` and no other `1D 56`. **Validates: Requirements 4.1**

### Property 6: The partial cut test cuts partly, twice
The bytes of `partial-cut` hold `1D 56 42 00` once, after the first slip's rows, and end with `1D 56 01`. They decode to one Bitmap with one `partialCutRows` entry, after the first slip. **Validates: Requirements 4.2**

### Property 7: No profile changes
After every check is built, `MUNBYN_ITPP047.cutter` is `full` and `MUNBYN_ITPP047.printer.partialCut` is not true. **Validates: Requirements 4.4**

### Property 8: The report names every interface and endpoint
For any generated device, the report text holds the maker ID and product ID as `0x` and four hex digits, and for every interface its number, class, subclass and protocol, and for every endpoint its number, direction and type. **Validates: Requirements 1.1, 1.2**

### Property 9: The report never shows undefined or null
For any generated device, including devices with no names, subclass or protocol, no report line holds `undefined` or `null`, and a missing item reads "not given". **Validates: Requirements 1.3, 1.4**

### Property 10: What is sent is what was built
Over the Fake_Usb, `sendCheck` for each kind gives `ok: true` and the Fake_Usb received exactly `buildCheckBytes(kind, width)`. **Validates: Requirements 2.6, 5.3**

### Property 11: A failure is a plain sentence
For a refused claim, a refused open, a cancelled chooser and a device with no OUT endpoint, `sendCheck` gives `ok: false` with the matching reason, and `FAILURE_LINES` of that reason holds no `Error`, `DOMException` or stack text. **Validates: Requirements 2.3, 2.4, 2.5**

### Property 12: The chooser rules
With `anyDevice` false, a device of class 0x00 and an unlisted maker is not found. With `anyDevice` true, it is. **Validates: Requirements 2.1, 2.2**

## Error Handling

`describeDevice` reads each optional field with a fallback to the text "not given". `buildCheckBytes` returns the kit's `Result` and never throws. `sendCheck` turns every rejection into a reason, as `createUsbTransport` does.

## Testing Strategy

- Property tests with `fast-check`, at least 100 runs each (`kit/web/test/check.ruler.property.test.ts`, `check.report.property.test.ts`).
- Unit tests for the cut bytes, the send flow, the failure sentences and the build (`check.cuts.unit.test.ts`, `check.send.unit.test.ts`, `check.build.test.ts`).
- Each test title starts `Property N:` for its property.
- The page itself (`main.ts`) is covered by the build test and by Tony's run on the real printer. It holds no decisions.
