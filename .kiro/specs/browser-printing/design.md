# Design Document

## Overview

Browser Printing is the last link in the chain. `raster-encoding` made bytes. This spec moves them.

```
ReceiptDocument --layout--> Page --render--> Bitmap --escposDriver.encode--> bytes
                                                                               |
                                              splitChunks (chunkBytes)         v
                                                                  +--- Transport.send(chunk) ---+
                                                                  |                             |
                                                          Screen_Printer                  Usb_Transport
                                                   decode the consumed bytes,           transferOut to the
                                                   draw them through a Surface          printer, via UsbLike
```

One function per job, `runJob`, draws, encodes, splits and sends. It reports each event to the pure `step` function of the job state machine. The Screen_Printer and the Usb_Transport both obey the one Transport contract, so `runJob` does not know which it has.

`kit/web` has three entries, so any page can use the kit:

| Entry | Holds | Imports |
| --- | --- | --- |
| `@tickertape/web` | Everything that decides something: the job machine, the Transports, paper, geometry, settings, text, view functions | `@tickertape/core` only |
| `@tickertape/web/dom` | Canvas Surface, browser Downloader, `localStorage`, `navigator.usb` getter | the DOM |
| `@tickertape/web/vue` | The ten Controls and one `usePrinting` hook | `vue`, the core |

Reused unchanged from `@tickertape/core`: `layout`, `render`, `getDriver`, `escposDriver`, `pngDriver`, `roundTrip`, `validateDeviceProfile`, `PROFILE_58MM`, `PROFILE_80MM`, `bodyFont`, and the types `Bitmap`, `Page`, `PrinterProfile`, `DeviceProfile`, `NormalizedDeviceProfile`, `Driver`, `Job` and `ReceiptDocument`. One packaging change in `kit/core`: an `exports` field in `kit/core/package.json`. It is needed because `kit/core/package.json` has no `main` or `exports`, so `import ... from "@tickertape/core"` does not resolve today. No source file in `kit/core` changes.

## Research

**What the core gives us.** Reading `kit/core/src/raster/` shows the facts this design leans on.

1. `PROFILE_58MM` and `PROFILE_80MM` name the `png` driver. Printing needs `escpos-raster`, so every Web_Device_Profile is built with `driver` set to `escpos-raster`, and `toEscposProfile` forces it. Without that, `getDriver(profile.driver)` would hand back the PNG driver and the printer would get a PNG file.
2. `PrinterProfile.paperWidth` is the print width in dots (384, 512 or 576), and `validateProfile` rejects any other value. `printHeadWidth` must be at least `paperWidth`. For the MUNBYN the width setting is therefore a pair of equal numbers, `paperWidth` and `printHeadWidth`, both 576 or both 512. `withPrintWidth` sets both.
3. The profile has no physical paper width. A 80 mm paper at 8 dots per mm is 640 dots wide, and a print width of 576 leaves 64 dots, 32 at each side. The `web` block adds `paperMm` so the Margin can be drawn.
4. `escposDriver.decode` reads a whole job. It fails with `malformed-escpos` on a Band cut short, and with "The last receipt has no cut after it" WHEN the cutter is not `none` and no cut arrived. Both would happen on a job that is half sent. Two steps fix this without a second decoder: cut the bytes at the last complete command and rewrite a half-sent Band to its whole rows, then decode with a copy of the profile whose `cutter` is `none`. With that cutter the decoder ends the last receipt with the end of the bytes. The paper is therefore decoded from the bytes by the real decoder, never counted by a separate formula.
5. A Band is `1D 76 30 00 xL xH yL yH` and then `x * y` data bytes, with `x` equal to `printHeadWidth / 8`. A feed is `1B 4A n` and a cut is `1D 56 m`. `ESC @` and the profile's drawer bytes come first. These are the same bytes the decoder is written from, so `paperFromBytes` can walk them.
6. `Page.plainText` is one line per row joined with `\n`. It is the text copy for screen readers.
7. `render` returns a Bitmap `printHeadWidth` wide whose height includes the trailing feed. The Slip is therefore as tall as the paper that would come out.

**Why the paper cannot run ahead.** The Screen_Printer owns no copy of the whole Bitmap. It owns the bytes it has been sent. Each reveal step is capped by `paperFromBytes(received, received.length)`, so a stalled or failed job stops the paper by construction, not by a check. This is the one rule that makes the screen printer an honest Transport.

**Feed speed.** `feedDotsPerSecond` is 2400 by default. At 8 dots per mm that is 300 mm a second. The first draft of this spec used 800 (100 mm a second, a printer's pace). Tony's roadmap answers for stages 5 and 9 ask for a quick feed, so the screen feed is no longer tied to a real printer. The number is an estimate chosen for the screen. It is not the speed of the MUNBYN or of any printer.

How the number was chosen. The body face is 12 by 24 dots (`kit/core/src/raster/fonts/build-tables.ts`), so a 576 dot print width holds 48 columns and a 384 dot width holds 32. A story of 1,250 words is about 7,000 to 7,500 characters with spaces. With word wrapping and paragraph gaps that is about 190 lines on 80 mm paper and about 290 lines on 58 mm paper, and at 24 dots a line about 4,600 and 7,000 rows. These row counts are estimates from character counts, not measured. At 800 dots a second the 58 mm story would feed for about 9 seconds, which is not quick. At 2400 it feeds for about 2 seconds on 80 mm paper and about 3 seconds on 58 mm paper. The test of Property 31 measures the real row counts and fails if either is above 4 seconds. The default is fixed by Requirements 4.4 and 20.1. If the test fails, the builder stops and reports the measured seconds, and changes neither the number nor the test. The speed is still stored with the device settings, so the owner can change it.

A step of 16 rows at 2400 dots a second is about 7 ms, which is about 150 steps a second. The canvas Surface therefore paints only the rows that are new in each step (`putImageData` with a dirty rectangle), not the whole Tile again.

**Finishing the feed.** The feed is a loop of waits. Finish_Feed ends the waits and nothing else. The Screen_Printer keeps one flag for the current Job, `skipping`, and one promise that settles when the flag is set. Each wait is `Promise.race([clock.sleep(ms), skipped])`, so a wait that is already running ends the moment `finishFeed()` is called, with no need for the Clock to fire. After that the loop shows `target` rows in one paint and every later `send` shows its rows on arrival. The target is still `paperFromBytes` of the Consumed_Bytes, so the paper cannot run ahead of the bytes. `runJob` does not know about the skip, so the bytes, the Chunks, the `send` results and the final Job_State are the same as for an unskipped Job. `open()` clears the flag and makes a new promise, so a skip never leaks into the next Job.

**Reduced motion.** `createScreenPrinter` takes an optional `reducedMotion: () => boolean`. `open()` reads it once. WHEN it is `true`, `open()` sets `skipping` at once, so the Job runs as a Job skipped before its first row. The core never touches `window`. `browserReducedMotion(win = window)` in the DOM entry returns `win.matchMedia("(prefers-reduced-motion: reduce)").matches`, and `false` WHEN `matchMedia` is missing or throws. `usePrinting` passes it to the Screen_Printer. A device that changes the setting while a Job runs gets the new value at the next Job.

**The tap.** The `ScreenPrinter` Control puts a click handler on the element that holds the canvas Tiles and emits `skip`. `usePrinting` turns `skip` into `finishFeed()` on the Screen_Printer. The Control adds no button and no text, so the roadmap's "no dead buttons" rule is not touched. The tap is for a pointer. A keyboard or screen-reader user has the text copy, which is whole from the first moment (Requirement 8.4), so nothing is hidden behind the feed. Apps that want a keyboard path can call `finishFeed` from their own control.

**Finding the printer.** WebUSB filters match on the device class or on the class of any interface, so `{ classCode: 0x07 }` finds a printer whose device class is 0 and whose interface class is 7. A cancelled chooser and a chooser with no matching device both end in a `NotFoundError`, so the code cannot tell them apart. Both are `no-printer-chosen`. Because of this, "any device" is not tried automatically. `PrinterConnect` offers a second button after a first attempt that chose nothing.

**Vendor IDs.** The IDs below are best-known and not proven. Evidence is from `usb.ids` (the Linux USB ID list, version 2026.11.25, read from `hwdb.d/usb.ids` in the systemd repository on 1 December 2026). `product listed` means that list names a thermal or receipt printer under that vendor. `owner only` means it names the vendor and no printer.

| ID | Maker | Evidence |
| --- | --- | --- |
| `0x04b8` | Seiko Epson | `usb.ids` names the owner. Epson's ESC/POS is the reference for every other maker. |
| `0x1504` | Bixolon | `usb.ids`, product listed: SRP-350II Thermal Receipt Printer |
| `0x1d90` | Citizen | `usb.ids`, product listed: Thermal Receipt Printer [CT-E351] |
| `0x2730` | Citizen | `usb.ids`, product listed: CT-S2000 Thermal Printer |
| `0x0dd4` | Custom Engineering | `usb.ids`, product listed: K80 80mm Thermal Printer |
| `0x154f` | SNBC | `usb.ids`, owner only |
| `0x0416` | Winbond Electronics | `usb.ids`, owner only. Budget 58 mm printers are said to reuse it. Not checked here. |
| `0x0fe6` | ICS Advent | `usb.ids`, owner only. Budget printers are said to reuse it. Not checked here. |
| `0x28e9` | GDMicroelectronics | `usb.ids`, owner only. Budget printers are said to reuse it. Not checked here. |

Star Micronics (`0x0519`) is left out because star printers are out of scope (`tech.md`). The MUNBYN is not in `usb.ids`. It may report its own ID or an Epson one, which is why class comes first.

**What fake-device tests prove.** The Fake_Usb proves that the code does the right thing for the calls and failures it was told about: a cancelled chooser, a refused claim, a cable pulled at byte N, a slow device. It does not prove anything about the MUNBYN ITPP047, its firmware, its buffer size, its real vendor ID, its print width or its drawer behaviour. Those are checked by hand on Wednesday evening with `kit/web/docs/first-real-print.md`.

**How the Controls are tested.** The tech steering says tests pass with no browser. Three ways to test a Vue component were weighed.

1. A DOM emulator (jsdom or happy-dom) with `@vue/test-utils`. It is simple to write, but it adds a large dependency, it behaves a little differently from a real browser, and it tempts tests to check markup rather than decisions.
2. A real browser (Playwright). It is the truest test and is forbidden here.
3. No DOM at all. Put every decision in a plain function in the core (`controlsVisible`, `statusView`, `errorView`, `connectView`, `rulerView`), test those as plain functions with fast-check, and render each Control to a string with `@vue/server-renderer`, which needs no DOM.

This spec uses option 3. A Control is a `defineComponent` with a render function and no template, so there is no compiler. It forwards props to a view function and events to the caller. The string render proves each Control produces the right text for each state and never prints `null` or `undefined`. It does not run `onMounted`, so the canvas code in the DOM entry is covered only by a small test with a hand-made recording `document`, and by the demo. That gap is stated here and in the final checkpoint.

**Cost of re-decoding.** Each `send` decodes the whole consumed prefix again. A 2,000 row receipt at 576 dots is about 144 KB. At 4,096 bytes a Chunk that is about 35 decodes of up to 144 KB, a few milliseconds each. This is accepted. An incremental decoder would be a second decoder, and one decoder is the point.

**Why a mirror is not built.** With a USB printer connected, bytes go to the printer only. The last Slip stays on screen. Showing the paper as the printer takes the bytes would need a tee Transport. It is a small later addition and is not built here.

## Architecture

```mermaid
graph TD
    DOC[ReceiptDocument] --> L[layout]
    L --> PG[Page]
    PG --> R[render]
    R --> BM[Bitmap]
    BM --> E[escposDriver.encode]
    E --> BY[bytes]
    BY --> SC[splitChunks]
    SC --> RJ[runJob]
    RJ --> JM[step: job state machine]
    RJ --> T{Transport}
    T --> SP[Screen_Printer]
    T --> UT[Usb_Transport]
    SP --> PB[paperFromBytes]
    PB --> D[escposDriver.decode]
    SP --> SF[Surface]
    UT --> UL[UsbLike]
    SF --> CV[canvas Surface, dom entry]
    SF --> MS[Memory_Surface, tests]
    UL --> NU[navigator.usb, dom entry]
    UL --> FU[Fake_Usb, tests]
    BM --> PNG[savePng via pngDriver]
    BY --> SB[saveBytes]
    JM --> VF[view functions]
    VF --> CT[ten Controls, vue entry]
```

Files:

```
kit/web/
  package.json            exports ".", "./dom", "./vue"; scripts; vue as optional peer
  tsconfig.json
  README.md               what the package is, the three entries, the ten Controls in priority order
  docs/first-real-print.md
  demo/index.html, demo/main.ts, demo/vite.config.ts
  src/
    index.ts              public exports of the core
    transport.ts          Transport, SendResult, OpenResult, FailureReason, splitChunks, toEscposProfile
    job.ts                JobState, JobEvent, initialJob, step
    run-job.ts            runJob
    profile.ts            WebDeviceProfile, munbyn-itpp047, generic-58mm, withPrintWidth
    settings.ts           PRINTER_KEY, LEGACY_KEYS, loadSettings, saveSettings, StorageLike
    support.ts            detectSupport
    paper.ts              paperFromBytes, bitmapToRgba
    geometry.ts           paperGeometry, TILE_ROWS, tileCount, tileBitmap
    surface.ts            Surface, Clock
    screen-printer.ts     createScreenPrinter
    save.ts               savePng, saveBytes, saveFileName, Downloader
    ruler.ts              rulerReading
    reader-text.ts        readerLines
    usb-like.ts           UsbLike, UsbDeviceLike, UsbFilter
    usb-vendors.ts        USB_VENDORS (data)
    usb-find.ts           findDevice, findEndpoint
    usb-transport.ts      createUsbTransport
    text.ts               SCREEN_TEXT, mergeText, fillText, ERROR_TEXT
    views.ts              controlsVisible, statusView, errorView, connectView, rulerView
    dom/
      index.ts            canvasSurface, browserDownloader, browserStorage, browserUsb, browserEnv, browserReducedMotion
    vue/
      index.ts            the ten Controls and usePrinting
      *.ts                one file per Control
  test/
    fake-usb.ts, fake-clock.ts, memory-surface.ts, arbitraries.ts, and the tests
```

## Components and Interfaces

### Package (Requirement 1, 18)

`kit/web/package.json` gets `exports`: `"."` to `./src/index.ts`, `"./dom"` to `./src/dom/index.ts`, `"./vue"` to `./src/vue/index.ts`. `dependencies`: `@tickertape/core` as `workspace:*`. `peerDependencies`: `vue` `^3.5.0`, with `peerDependenciesMeta.vue.optional` true. `devDependencies`: `vue`, `@vue/server-renderer`, `vite`, `fast-check`, `typescript`, `vitest`. Scripts: `test`, `typecheck`, `demo:dev`, `demo:build`. The root `vitest.config.ts` already includes `**/*.test.ts` and uses `environment: "node"`, so `kit/web/test/` needs no separate vitest project. The root `tsconfig.json` already includes `kit`, and the default TypeScript libraries include the DOM types, so `kit/web/tsconfig.json` stays as it is.

### Transport (Requirement 2)

```ts
type FailureReason = "in-use" | "unplugged" | "write-failed" | "wrong-device" | "draw-failed";
type OpenResult = { ok: true } | { ok: false; reason: "no-printer-chosen" | FailureReason };
type SendResult = { ok: true } | { ok: false; reason: FailureReason; acceptedBytes: number };

interface Transport {
  readonly id: "screen" | "usb";
  open(): Promise<OpenResult>;
  send(chunk: Uint8Array): Promise<SendResult>;
  close(): Promise<void>;
}

function splitChunks(bytes: Uint8Array, chunkBytes: number): Result<{ chunks: Uint8Array[] }>;
function toEscposProfile(p: WebDeviceProfile): Result<{ profile: NormalizedDeviceProfile }>;
```

`Result<T>` here is `kit/web`'s own `({ ok: true } & T) | { ok: false; error: WebError }`, with `WebError { code, message, field? }`. It has the same shape as the core's `Result` and does not import core's internal `fail`. `toEscposProfile` copies the `DeviceProfile` part of the Web_Device_Profile, sets `driver` to `escpos-raster`, and calls `validateDeviceProfile`.

### Job state machine (Requirement 3)

```ts
type JobState =
  | { kind: "idle" }
  | { kind: "drawing" }
  | { kind: "sending"; accepted: number; total: number }
  | { kind: "done" }
  | { kind: "failed"; reason: FailureReason }
  | { kind: "no-printer-chosen" };

type JobEvent =
  | { kind: "start" } | { kind: "drawn"; chunks: number } | { kind: "chunkAccepted" }
  | { kind: "chunkRefused"; reason: FailureReason } | { kind: "drawFailed" }
  | { kind: "chooserCancelled" } | { kind: "openFailed"; reason: FailureReason };

function initialJob(): JobState;
function step(state: JobState, event: JobEvent): JobState;
```

The connect prompt happens while the state is `sending` with `accepted` 0, because the printer is opened after the bytes are ready. A `drawn` with `chunks` below 1 is not allowed and leaves the state as it is.

### runJob (Requirements 2, 3, 6, 13)

```ts
async function runJob(input: {
  document: ReceiptDocument;
  profile: WebDeviceProfile;
  transport: Transport;
  onState(state: JobState): void;
  onReady?(ready: { bitmap: Bitmap; bytes: Uint8Array; plainText: string }): void;
}): Promise<JobState>;
```

It runs `start`, then `layout` and `render` on `profile.printer`, then `escposDriver.encode`, then `splitChunks`, then reports `onReady` (so `SavePng`, `SaveBytes` and the text copy have their inputs) and `drawn`. A failure in any of these is `drawFailed`. It then calls `transport.open()`: `no-printer-chosen` becomes `chooserCancelled`, another reason becomes `openFailed`. It sends each Chunk in order, reports `chunkAccepted` or `chunkRefused`, and stops at the first refusal. It always calls `transport.close()` at the end. It returns the final state and never throws.

### Profiles and settings (Requirement 4)

```ts
interface WebSettings { paperMm: 58 | 80; chunkBytes: number; feedDotsPerSecond: number }
type WebDeviceProfile = DeviceProfile & { readonly web: WebSettings };

const MUNBYN_ITPP047: WebDeviceProfile;   // name "munbyn-itpp047"
const GENERIC_58MM: WebDeviceProfile;     // name "generic-58mm"
function withPrintWidth(p: WebDeviceProfile, dots: number): Result<{ profile: WebDeviceProfile }>;
```

`MUNBYN_ITPP047` is `{ ...PROFILE_80MM, name: "munbyn-itpp047", driver: "escpos-raster", transport: "usb", cutter: "full", web: { paperMm: 80, chunkBytes: 4096, feedDotsPerSecond: 2400 } }`. `GENERIC_58MM` has the same `feedDotsPerSecond`. The 80 mm face is the body face of the core. `chunkBytes` and `feedDotsPerSecond` are estimates until the first real print.

```ts
interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
interface SavedSettings { profile: string; paperMm: 58 | 80; printWidth: 384 | 512 | 576 }

const PRINTER_KEY = "tickertape:printer:1";                       // one key for every page (morning fix 1e)
const LEGACY_KEYS = ["paper:device", "stories:device"];            // carried over in this order, then removed
function loadSettings(storage: StorageLike, fallback: WebDeviceProfile): WebDeviceProfile;
function saveSettings(storage: StorageLike, profile: WebDeviceProfile): void;
```

The saved value is JSON with exactly the `SavedSettings` fields. `loadSettings` applies `withPrintWidth` to the fallback and ignores anything it cannot use. The three pages share one printer, so they share one key. `loadSettings` reads `PRINTER_KEY`. WHEN it is empty it reads `paper:device`, then `stories:device`, copies the first usable one to `PRINTER_KEY`, and removes both older keys. `usePrinting` saves on every paper change, and reads the key again at each print and on the `storage` event, so a page open in another tab follows a change. The `appName` option of `usePrinting` stays for callers but no longer picks a key. `localStorage` is per origin: in dev (ports 5173, 5174, 5175) the pages cannot share, and the published site and release preview serve all three from one origin. The per-printer paper memory (`tickertape.printer.<vendor:product>`, printer-settings) never had an app name in its key, so it is already one shared place.

### Paper from bytes (Requirement 5)

```ts
function paperFromBytes(bytes: Uint8Array, consumed: number, profile: NormalizedDeviceProfile): Result<{ bitmap: Bitmap | null }>;
```

Steps: (1) start at offset `2 + drawerOff.length` and return `bitmap: null` if `consumed` is smaller; (2) walk commands (`GS v 0` Band, `ESC J` feed, `GS V` cut) from there, keeping the end of the last command that lies wholly inside `consumed`; (3) if a Band starts inside `consumed` and its 8 header bytes and at least one whole row are there, build a copy of the header with the row count set to the whole rows available, and append those rows; (4) decode that array with `escposDriver.decode` and `{ ...profile, cutter: "none" }`; (5) return the first receipt's Bitmap. A walker that meets an unknown byte returns a `malformed-escpos` failure with the offset.

```ts
function bitmapToRgba(bitmap: Bitmap, rows: number): Uint8ClampedArray; // ink 0,0,0,255 ; paper 255,255,255,255
```

### Surface and Clock (Requirements 6, 7)

```ts
interface Surface {
  begin(info: { widthDots: number; marginLeftDots: number; marginRightDots: number }): void;
  /** Tile `index` holds the rows decoded so far. Show only the first `visibleRows` of it. */
  paintTile(index: number, tile: Bitmap, visibleRows: number): void;
  detach(): void;
  clear(): void;
}
interface Clock { sleep(ms: number): Promise<void> }
```

### Screen_Printer (Requirement 6)

```ts
interface ScreenPrinter extends Transport {
  readonly id: "screen";
  consumedBytes(): number;
  shownRows(): number;
  tearOff(): boolean;               // true when the Slip detached
  onTear(listener: () => void): () => void;
  /** Ends the waits of the feed for the current Job. Changes no byte and no result. */
  finishFeed(): boolean;            // true when it ended a feed that was still waiting
}
function createScreenPrinter(o: {
  surface: Surface; profile: WebDeviceProfile; clock: Clock;
  reducedMotion?: () => boolean;    // read at each open(); absent means false
}): ScreenPrinter;
```

`send(chunk)`: append to the received bytes; call `paperFromBytes(received, received.length, profile)`; on failure, return `draw-failed`; let `target` be that Bitmap's height; WHEN `skipping` is set, paint rows `shown` to `target` once, set `shown = target` and return `ok`; otherwise, while `shown < target`, take `rows = min(16, target - shown)`, wait `rows / feedDotsPerSecond * 1000` ms as `Promise.race([clock.sleep(ms), skipped])`, WHEN `skipping` became set during the wait paint rows `shown` to `target` once and stop, otherwise set `shown += rows`, and repaint every Tile whose rows changed through `paintTile(i, tileBitmap(bitmap, i), clamp(shown - i * 2000, 0, tileHeight))`. Return `ok`. `shown` is never above the height of the bitmap decoded from the consumed bytes, so the Surface never gets a row the bytes have not paid for, skipped or not.

`finishFeed()` returns `false` WHEN `skipping` is already set, WHEN the paper has stopped, or WHEN `open()` has not been called for this Job. Otherwise it sets `skipping`, settles `skipped` and returns `true`. `open()` clears the Surface and the Consumed_Bytes as before, clears `skipping`, makes a new `skipped` promise, then sets `skipping` WHEN `reducedMotion?.()` is `true`.

### Geometry, tiles, reader text, ruler (Requirements 7, 8, 10)

```ts
const TILE_ROWS = 2000;
function paperGeometry(widthDots: number, paperMm: number, dotsPerMm: number, availableDevicePixels: number):
  { scale: number; marginLeftDots: number; marginRightDots: number; paperWidthDots: number };
function tileCount(rows: number): number;
function tileBitmap(bitmap: Bitmap, index: number): Bitmap;
function readerLines(plainText: string, text: ScreenText): string[];
function rulerReading(bitmap: Bitmap, rows: number, dotsPerMm: number): { lengthCm: number; inkMetres: number };
```

`paperWidthDots` is `max(widthDots, paperMm * dotsPerMm)`. `scale` is `max(1, floor(availableDevicePixels / paperWidthDots))`. Rows of a Bitmap are contiguous bytes, so `tileBitmap` is a `slice` of `data`. `rulerReading` counts set bits with a 256 entry table. Ink in metres is `inkDots / dotsPerMm / 1000`. It is the length of the dots laid end to end, which lets a developer compare how heavy two receipts are. A mark on a thermal head is the whole point of the readout, and it is not a claim about the paper.

### Saving (Requirement 9)

```ts
interface Downloader { download(name: string, mime: string, bytes: Uint8Array): void }
function saveFileName(date: Date, paperMm: 58 | 80, extension: "png" | "escpos"): string;
function savePng(bitmap: Bitmap, d: { downloader: Downloader; profile: WebDeviceProfile; now: Date }): Result;
function saveBytes(bytes: Uint8Array, d: { downloader: Downloader; profile: WebDeviceProfile; now: Date }): Result;
```

`saveFileName` gives `tickertape-2026-12-02-80mm.escpos`. The date is UTC, so the name does not depend on the machine's zone. `savePng` calls `getDriver("png")` and `encode`.

### USB (Requirements 11, 12, 13)

```ts
interface UsbEndpointLike { endpointNumber: number; direction: "in" | "out"; type: "bulk" | "interrupt" | "isochronous" }
interface UsbAlternateLike { interfaceClass: number; endpoints: readonly UsbEndpointLike[] }
interface UsbInterfaceLike { interfaceNumber: number; alternates: readonly UsbAlternateLike[] }
interface UsbConfigurationLike { configurationValue: number; interfaces: readonly UsbInterfaceLike[] }
interface UsbDeviceLike {
  readonly vendorId: number; readonly productId: number;
  readonly configuration: UsbConfigurationLike | null;
  readonly configurations: readonly UsbConfigurationLike[];
  open(): Promise<void>; selectConfiguration(value: number): Promise<void>;
  claimInterface(n: number): Promise<void>;
  transferOut(endpoint: number, data: Uint8Array): Promise<{ status: "ok" | "stall" | "babble"; bytesWritten: number }>;
  close(): Promise<void>;
}
interface UsbFilter { classCode?: number; vendorId?: number }
interface UsbLike {
  getDevices(): Promise<UsbDeviceLike[]>;
  requestDevice(options: { filters: UsbFilter[] }): Promise<UsbDeviceLike>;
  addEventListener(type: "connect" | "disconnect", listener: (e: { device: UsbDeviceLike }) => void): void;
  removeEventListener(type: "connect" | "disconnect", listener: (e: { device: UsbDeviceLike }) => void): void;
}
```

`requestDevice` rejects when the chooser is cancelled. That rejection is the only one that means `no-printer-chosen`.

```ts
function findDevice(usb: UsbLike, o: { anyDevice: boolean }): Promise<{ ok: true; device: UsbDeviceLike } | { ok: false; reason: "no-printer-chosen" | FailureReason }>;
function findEndpoint(device: UsbDeviceLike): { interfaceNumber: number; endpointNumber: number } | null;
function createUsbTransport(o: { usb: UsbLike; profile: WebDeviceProfile; anyDevice?: boolean }): Transport;
```

`findDevice` calls `getDevices()` first and ranks each device: class 0x07 (rank 0), listed vendor (rank 1), other (rank 2). Rank 2 devices are used only WHEN `anyDevice` is true. With none usable, it calls `requestDevice` with `[{ classCode: 0x07 }, ...USB_VENDORS.map(v => ({ vendorId: v.vendorId }))]`, or with `[]` WHEN `anyDevice` is true.

`open()`: `findDevice`, `device.open()`, `selectConfiguration` if `configuration` is null, `findEndpoint`, then `claimInterface`. A rejection of `claimInterface` is `in-use`. A rejection of `open` is `in-use`. No endpoint is `wrong-device`. `send(chunk)`: `transferOut`; accepted only with status `ok` and `bytesWritten === chunk.length`. A `disconnect` event for this device sets a flag, and every later `send` returns `unplugged`. A rejection with the name `NetworkError` is `unplugged`, any other rejection or a short write is `write-failed`. `close()` calls `device.close()` inside a try.

### Fake_Usb (Requirement 11)

```ts
function createFakeUsb(o: {
  devices: FakeDeviceSpec[];            // vendorId, productId, interfaceClass, known: boolean
  chooser: "pick-first" | "cancel";
  claim: "ok" | "refuse";
  dropAfterBytes?: number;
  slowMs?: number;
  clock: Clock;
}): { usb: UsbLike; log: string[]; received(): Uint8Array; fire(type: "connect" | "disconnect"): void };
```

It lives in `kit/web/test/fake-usb.ts` and has its own test file. `dropAfterBytes` N makes `transferOut` accept `min(length, N - written)` bytes and report `bytesWritten` as that number, and then reject with a `NetworkError`-named object and fire `disconnect`. `slowMs` makes each `transferOut` await `clock.sleep(slowMs)`.

### Support (Requirement 14)

```ts
function detectSupport(env: { usb?: unknown; isSecureContext?: boolean }): { canPrint: boolean };
```

`browserEnv()` in the DOM entry reads `navigator.usb` and `isSecureContext`.

### Screen text (Requirement 15)

`SCREEN_TEXT` is one object. `ERROR_TEXT` maps each Failure_Reason to `{ title, steps }`. `mergeText(overrides)` returns a new object. `fillText("Printing, {percent}% sent.", { percent: 40 })` returns `Printing, 40% sent.`.

**Screen text.** These are the default strings. Each state is listed once.

| Key | Text |
| --- | --- |
| `printButton` | Print receipt |
| `printButtonBusy` | Printing |
| `connectButton` | Connect a printer |
| `connectAnyButton` | Show all USB devices |
| `connectHint` | Printed on screen. Connect a printer to print it on paper. |
| `connectedWord` | Connected |
| `printerLine` | Printer: {paper} mm paper, {dots} dots |
| `changeButton` | Change |
| `recognisedLine` | Recognised: {name}, {paper} mm |
| `askPaper` | Which paper is in your printer? |
| `widthTestButton` | 2 cm width test |
| `widthTestHint` | Prints a short strip that marks both edges. |
| `connectAfterCancel` | No printer was chosen. If yours is not in the list, show all USB devices. |
| `savePngButton` | Save as PNG |
| `saveBytesButton` | Save print file |
| `tearButton` | Tear off slip |
| `statusIdle` | Ready to print. |
| `statusDrawing` | Getting your receipt ready. |
| `statusPrinting` | Printing, {percent}% sent. |
| `statusDone` | Done. Your receipt has printed. |
| `statusFailed` | The receipt did not finish printing. |
| `statusNoPrinter` | No printer chosen. Your receipt is on the screen. |
| `browserNote` | Printing to a printer works in Chrome and Edge, on a computer or an Android phone. You can still see and save your receipt here. |
| `paperLabel` | Paper size |
| `paper58` | 58 mm paper |
| `paper80` | 80 mm paper |
| `widthLabel` | Print width |
| `width384` | 384 dots |
| `width512` | 512 dots |
| `width576` | 576 dots |
| `widthHint` | The printer's test page shows the right width. |
| `receiptNoText` | This receipt has no text. |
| `slipLabel` | Your receipt |
| `rulerLength` | Length: {cm} cm |
| `rulerInk` | Ink: {metres} m |
| `notAvailable` | Not available |

`statusDone` and `statusFailed` appear only for a Job in that state. The text for `PrinterStatus` states "no printer chosen" in plain words and never in the failed colour.

Error text, for each Failure_Reason:

| Reason | Title | Steps |
| --- | --- | --- |
| `in-use` | Something else on this computer is using the printer. | 1. Close any other program or browser tab that prints to this printer. 2. Unplug the printer, wait a few seconds and plug it in again. 3. Choose Connect a printer, then Print receipt. 4. If it still fails, choose Save print file and ask the person who looks after the printer. |
| `unplugged` | The printer was unplugged before the receipt finished. | 1. Plug the printer back in and check that it is switched on. 2. Tear off the part that did print. 3. Choose Connect a printer, then Print receipt to start again from the top. |
| `write-failed` | The printer stopped taking the receipt. | 1. Check that the printer has paper and that its lid is shut. 2. Switch the printer off and on again. 3. Choose Print receipt to try again. 4. If it still fails, choose Save print file. |
| `wrong-device` | That device cannot print receipts. | 1. Choose Connect a printer again. 2. Pick the receipt printer from the list. 3. If it is not in the list, choose Show all USB devices. |
| `draw-failed` | The receipt could not be drawn. | 1. Choose Print receipt to try again. 2. If it fails again, reload the page and try once more. |

Error text avoids contractions so the sentences stay short and plain.

### Views (Requirement 16)

```ts
type ControlName = "ScreenPrinter" | "PrintButton" | "PrinterConnect" | "PrinterStatus" | "BrowserNote"
                 | "ErrorNotice" | "SavePng" | "SaveBytes" | "PaperPicker" | "DevRuler";
const CONTROL_ORDER: readonly ControlName[];   // the priority order, last is cut first

function controlsVisible(s: { receiptShown: boolean; canPrint: boolean; job: JobState; slipExists: boolean; developer: boolean }): Record<ControlName, boolean>;
function statusView(job: JobState, text: ScreenText): { kind: "idle" | "printing" | "done" | "failed" | "no-printer"; line: string };
function errorView(reason: FailureReason, text: ErrorTextMap): { title: string; steps: string[] };
function connectView(s: { afterCancel: boolean }, text: ScreenText): { primary: string; showAny: boolean; hint: string };
function rulerView(r: { lengthCm: number; inkMetres: number } | null, text: ScreenText): string[];
```

Visibility rules: `ScreenPrinter`, `PrintButton`, `PrinterStatus`, `PaperPicker` always show. `PrinterConnect` shows only WHEN `receiptShown` and `canPrint`. `BrowserNote` shows only WHEN not `canPrint`. `ErrorNotice` shows only WHEN `job.kind` is `failed`. `SavePng` and `SaveBytes` show only WHEN `slipExists`. `DevRuler` shows only WHEN `developer`. The first six Controls are the safe minimum.

### Controls and the hook (Requirement 16)

Each Control is `defineComponent({ name, props, emits, setup() { return () => h(...) } })`. Props and events:

| Control | Props | Emits |
| --- | --- | --- |
| `ScreenPrinter` | `surfaceReady`, `plainText`, `text` | `surface` (the DOM `Surface`, once mounted), `tear`, `skip` (a tap on the paper) |
| `PrintButton` | `job`, `text` | `print` |
| `PrinterConnect` | `visible`, `afterCancel`, `text` | `connect`, `connectAny` |
| `PrinterStatus` | `job`, `text` | none |
| `BrowserNote` | `visible`, `text` | none |
| `ErrorNotice` | `job`, `text` | none |
| `SavePng` | `visible`, `stopped`, `text` | `save` |
| `SaveBytes` | `visible`, `text` | `save` |
| `PaperPicker` | `paperMm`, `printWidth`, `text` | `change` |
| `DevRuler` | `developer`, `reading`, `text` | none |

`usePrinting({ document, profile, appName, env, reducedMotion })` is the one hook. It holds the `JobState`, the profile, the Slip data and the current Transport (Screen_Printer until `connect` succeeds), and exposes `print`, `connect`, `connectAny`, `tearOff`, `savePng`, `saveBytes` and `setPaper`. `finishFeed` calls `finishFeed()` on the Screen_Printer WHEN it is the Transport in use, and returns `false` otherwise. The hook takes an optional `reducedMotion?: () => boolean` and passes it unchanged to `createScreenPrinter`. It never imports `browserReducedMotion`, because `src/vue/` imports only `vue` and the core. The page that calls the hook (the demo, and later each app) passes `reducedMotion: browserReducedMotion` from `@tickertape/web/dom`. `env` stays `{ usb?: unknown; isSecureContext?: boolean }`, the shape `detectSupport` takes. It uses Vue `ref` only to make them reactive. All decisions come from the core.

### DOM entry

`canvasSurface(container, doc, devicePixelRatio)` makes one `canvas` per Tile, sets its width to the dots, its height to the Tile rows, and its CSS size to a whole number of device pixels, with `image-rendering: pixelated`. It paints with `putImageData(bitmapToRgba(...))`. `browserDownloader()` uses a `Blob`, a temporary link and `URL.revokeObjectURL`. `browserStorage()` returns `localStorage` wrapped so that a throw becomes a no-op. `browserUsb()` returns `navigator.usb` or `undefined`. `browserReducedMotion(win)` returns the Reduced_Motion setting as a boolean. `canvasSurface` paints only the rows that are new at each `paintTile` call. These files are short and hold no decisions.

## Data Models

All data is plain. `Bitmap`, `DeviceProfile` and `Page` are core types. `WebDeviceProfile`, `JobState`, `JobEvent`, `SavedSettings` and `USB_VENDORS` entries (`{ vendorId, maker, evidence }`) are JSON. The saved setting is `{"profile":"munbyn-itpp047","paperMm":80,"printWidth":576}` under `tickertape:<appName>:device`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Each one below names the requirement it checks. Each test carries the tag `// Feature: browser-printing, Property N: <title>`, with the colon, and is named after its property. A property tested in two files (17, 24, 29, 32) carries the same `Property N:` tag in both.*

### Property 1: A job is done only when every chunk was accepted

For all event sequences from `initialJob()`, `step` never throws, and the state is `done` only WHEN the sequence has `start`, then `drawn` with N chunks, then exactly N `chunkAccepted` events with no `chunkRefused`, `openFailed`, `chooserCancelled` or `drawFailed` before the last one.

**Validates: Requirements 3.1, 3.3, 3.4, 3.7, 3.8**

### Property 2: Failed, done and no printer chosen are final

For all sequences and all states from them in `done`, `failed` or `no-printer-chosen`, any further event returns the same state, deeply equal. A cancelled chooser never gives `failed`, and a refusal never gives `no-printer-chosen`.

**Validates: Requirements 3.5, 3.6**

### Property 3: Chunks rebuild the bytes

For all byte arrays of 1 to 20,000 bytes and `chunkBytes` of 1 to 5,000, `splitChunks` returns chunks that are each at most `chunkBytes` long, all but the last exactly that long, and whose concatenation equals the input. For `chunkBytes` below 1 or not whole, or for empty bytes, it returns a failure and no chunks.

**Validates: Requirements 2.4, 2.5**

### Property 4: Printing always uses ESC/POS

For all Web_Device_Profiles and print widths, `toEscposProfile` gives a profile whose `driver` is `escpos-raster`, and `escposDriver.encode` of a random Bitmap of that width starts with `1B 40`.

**Validates: Requirement 2.6**

### Property 5: The paper never exceeds the bytes consumed

For random Bitmaps, widths 384, 512 and 576, and every `consumed` from 0 to the length of the bytes (all values for short jobs, a sample for long ones), `paperFromBytes` succeeds, its row count never decreases as `consumed` grows, never exceeds the Bitmap height, is 0 WHEN `consumed` is below `2 + drawerOff.length`, and equals the Bitmap height WHEN `consumed` is the full length. Band limits from 1 to 255 are covered, so half-sent Bands occur.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5**

### Property 6: A part of the paper is a part of the receipt

For the same cases, the rows of `paperFromBytes` equal the top rows of the whole Bitmap dot for dot.

**Validates: Requirement 5.6**

### Property 7: Corrupt bytes give a failure and not a throw

For valid bytes with one byte changed or the end cut, and for random bytes, `paperFromBytes` returns a result and does not throw, and a failure names an offset inside the input.

**Validates: Requirement 5.7**

### Property 8: The screen paper never runs ahead of the bytes

For random Bitmaps and random chunk sizes, with a fake Clock and a Memory_Surface, every `paintTile` call leaves the total visible rows at or below the Paper_Rows of `consumedBytes()` at that moment, and `shownRows()` never decreases. When the sender stops after K chunks, the paper stops at the rows of those K chunks and is below the full height WHEN the job is not complete. WHEN corrupt bytes arrive, the paper stops where it is and `send` returns `draw-failed`.

**Validates: Requirements 6.3, 6.4, 6.5, 6.7**

### Property 9: The paper feeds at the set speed

For random Bitmaps and `feedDotsPerSecond` from 50 to 5,000, with no skip and no Reduced_Motion, the total time slept on the fake Clock for a whole job equals `height / feedDotsPerSecond` seconds, to within one step of 16 rows.

**Validates: Requirements 6.4, 6.11**

### Property 10: The screen shows the dots that would print

For random Bitmaps, the Tiles that the Memory_Surface holds at the end, joined in order and cut to the height, equal the original Bitmap dot for dot, and `shownRows()` equals its height.

**Validates: Requirements 6.3, 6.6**

### Property 11: Tear-off works only on a stopped slip

For random jobs stopped at a random point, `tearOff()` returns `false` and changes nothing WHILE a `send` is waiting, and returns `true`, calls `surface.detach()` once and tells the listeners once WHEN the paper has stopped. A second call returns `false`.

**Validates: Requirement 6.9**

### Property 12: Tiles cover the paper exactly

For all heights from 1 to 12,000, `tileCount` equals `ceil(height / 2000)`, every Tile is at most 2,000 rows, and the Tiles joined equal the Bitmap.

**Validates: Requirements 7.4, 7.5, 7.6**

### Property 13: Dots are whole pixels and margins match the profile

For all widths in {384, 512, 576}, paper widths in {58, 80}, `dotsPerMm` from 6 to 12 and available pixels from 100 to 6,000, `scale` is a whole number of 1 or more, `scale * paperWidthDots` is at most the available pixels WHEN `scale` is above 1, `scale + 1` would not fit, and both margins equal `max(0, floor((paperMm * dotsPerMm - width) / 2))`. For (80, 576, 8) the margin is 32. For (58, 384, 8) it is 40.

**Validates: Requirements 7.1, 7.2, 7.3**

### Property 14: Dots become black and white pixels

For random Bitmaps and row counts, `bitmapToRgba` returns `rows * width * 4` values, each pixel is black and opaque for ink and white and opaque for paper.

**Validates: Requirement 7.7**

### Property 15: Saved files have the right names and bytes

For random dates and paper widths, `saveFileName` matches `^tickertape-\d{4}-\d{2}-\d{2}-(58|80)mm\.(png|escpos)$` and the date is the UTC date. `saveBytes` gives the Downloader bytes equal to the encoded job, and `escposDriver.decode` of them equals the Bitmap. `savePng` gives bytes that `pngDriver.decode` reads back to the Bitmap. A throwing Downloader gives a failure, not a throw.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 16: The ruler reads true

For random Bitmaps and `dotsPerMm` from 6 to 12, `lengthCm` equals `rows / dotsPerMm / 10`, `inkMetres` equals the counted ink dots in those rows divided by `dotsPerMm * 1000`, and both never decrease as `rows` grows.

**Validates: Requirements 10.1, 10.3**

### Property 17: Developers see the ruler and visitors do not

For all inputs, `controlsVisible(...).DevRuler` is true if and only if `developer` is true, and `developer` is false when no option is given.

**Validates: Requirement 10.4**

### Property 18: Finding a printer follows the order

For random lists of known devices (class 7, listed vendor, other, in any order) and random choosers, `findDevice` returns the best-ranked known device and does not call `requestDevice` WHEN a usable known device exists. With none known, it calls `requestDevice` once, with the class filter first and then one vendor filter per listed vendor, and with an empty filter list only WHEN `anyDevice` is true. A device with no OUT endpoint gives `wrong-device`.

**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.6**

### Property 19: A cancelled chooser is never a failure

For all runs where the Fake_Usb cancels the chooser, `runJob` ends in `no-printer-chosen`, never `failed`, writes nothing to the console, and the status line is `statusNoPrinter`.

**Validates: Requirement 13.6**

### Property 20: A cable pulled halfway is a failed job

For random jobs and every `dropAfterBytes` N from 0 to the byte count, WHEN N is below the byte count `runJob` ends in `failed` and never `done`, the device holds at most N bytes, and the bytes it holds are a prefix of the job. WHEN N is the byte count or more, it ends in `done` and the device holds every byte. A refused claim ends in `failed` with `in-use` and no byte written.

**Validates: Requirements 13.2, 13.3, 13.4, 13.5**

### Property 21: A slow device gets every byte in order

For random jobs and `slowMs` from 0 to 50 on the fake Clock, the bytes the Fake_Usb received equal the encoded job, and `transferOut` was never called twice at once.

**Validates: Requirements 13.1, 13.8**

### Property 22: One shared setting

For random profiles, `saveSettings` then `loadSettings` returns the same print width and paper width, and a second storage handle on the same data (another page) sees it. With only `paper:device` and `stories:device` saved, the Morning Paper's value is carried over; with only `stories:device`, that one; and both old keys are gone afterwards. With a shared key and an old key, the shared key wins. For random text in the key (not JSON, wrong types, a width of 500), `loadSettings` returns the fallback and does not throw. A storage that throws on `setItem` does not stop `saveSettings`.

**Validates: Requirements 4.3, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11**

### Property 23: Every profile validates at every width

For both Web_Device_Profiles and the widths 384, 512 and 576, `withPrintWidth` succeeds and `validateDeviceProfile` accepts the result with its `web` block removed. For other widths, `withPrintWidth` fails and names `printWidth`.

**Validates: Requirements 4.1, 4.2, 4.3, 4.5**

### Property 24: Only a browser that can print is offered a printer

For all `env` values, `canPrint` is true only WHEN `usb` is present and `isSecureContext` is true, and `detectSupport` never throws. `controlsVisible` shows `BrowserNote` if and only if `canPrint` is false, and never shows `ErrorNotice` for an unsupported browser.

**Validates: Requirements 14.1, 14.2, 14.3**

### Property 25: Screen text follows the style rules

For every default string, every error title and every error step, and for `fillText` with random values and with missing values, the text has no em dash, no en dash, no `!`, no `null`, no `undefined`, no `Error`, no `Exception`, no `{`, and none of the US spellings in the test's list (`center`, `color`, `meter`, `gray`, `favorite`). Every error has at least two steps. `mergeText` ignores a key that does not exist.

**Validates: Requirements 15.2, 15.3, 15.5, 15.6**

### Property 26: The Controls show what they should and nothing else

For all combinations of the inputs to `controlsVisible`, `PrinterConnect` is visible only WHEN a receipt has appeared and the browser can print, the `CONTROL_ORDER` has the ten names in the priority order of Requirement 16.1, and `ErrorNotice` is visible only for `failed`. For every Failure_Reason, `errorView` gives the title and the steps of the table and nothing from a raw error.

**Validates: Requirements 16.1, 16.4, 16.5, 16.8, 14.2**

### Property 27: Rendered Controls never show null or undefined

For every Control, rendered with `@vue/server-renderer` in every state the design lists (every Job_State, every Failure_Reason, `developer` on and off, `visible` on and off, with and without a reading), the HTML contains no `null`, `undefined`, `NaN` or empty button, `PrintButton` is disabled for `drawing` and `sending` only, `DevRuler` renders nothing unless `developer` is true, `ScreenPrinter` marks its canvas `aria-hidden` and holds every line of `plainText`, and `PrinterStatus` shows a line from the text table.

**Validates: Requirements 16.6, 16.7, 16.9, 16.11, 16.13, 8.1, 8.2, 8.3**

### Property 28: Finishing the feed changes the drawing and nothing else

For random Bitmaps, random chunk sizes and a call to `finishFeed()` after the Nth sleep request, with N from 1 to the number of sleeps the unskipped baseline made (the only call that always ends a wait; the no-op points belong to Property 29), a Job run through `runJob` and the Screen_Printer on a Clock whose `sleep` never settles (so only `finishFeed()` can end a wait) ends in the same Job_State as a baseline Job run unskipped on the fake `Clock` of `kit/web/test/fake-clock.ts`, every `send` returns the same result, `consumedBytes()` is the same, and the Tiles that the Memory_Surface holds at the end equal the Tiles of the unskipped Job dot for dot. After the call no further sleep is requested, and after every `paintTile` the visible rows are at most the Paper_Rows of the Consumed_Bytes. A call made before `open()` does not carry into the next Job.

**Validates: Requirements 20.3, 20.4, 20.5, 20.6**

### Property 29: A tap with nothing feeding does nothing

For random Jobs, `finishFeed()` returns `false` and changes no Surface call and no count WHEN it is called before `open()`, after the paper has stopped (done or failed), or a second time in the same Job. It returns `true` exactly once for a Job that was still feeding, and `false` for the Usb_Transport path of `usePrinting`.

**Validates: Requirements 20.6, 20.9**

### Property 30: Reduced motion never animates

For random Bitmaps and random chunk sizes, with `reducedMotion` returning `true`, the fake Clock records no sleep at all, each `send` calls `paintTile` at most once for each Tile its rows touch, the bytes and Job result equal those of an animated Job, and the final Tiles equal the animated Tiles dot for dot. With `reducedMotion` absent or returning `false`, the Job animates (sleeps are recorded). `reducedMotion` is read at `open()`: a value that changes in the middle of a Job has no effect until the next `open()`.

**Validates: Requirements 20.7, 20.8**

### Property 31: A 1,250 word story feeds in a few seconds

For both Web_Device_Profiles at their default print widths, and for generated stories of 1,250 words (words of 3 to 9 letters, sentences of 5 to 20 words, paragraphs of 3 to 8 sentences, from a seeded generator), laid out with `layout` and `render`, the total time slept on the fake Clock for an animated Job equals `height / feedDotsPerSecond` seconds within one step, and is 4 seconds or less. The default `feedDotsPerSecond` of both profiles is 2400.

**Validates: Requirements 4.4, 20.1**

### Property 32: The text copy is there before the paper moves and does not change

For random documents, `onReady` reports `plainText` before the first `send`, `readerLines(plainText)` is the same for an animated Job, a Job finished by `finishFeed()` and a Job with `reducedMotion` true, and the `ScreenPrinter` Control renders every line of it in every one of those cases.

**Validates: Requirements 8.4, 20.10**

## Unit and golden tests

These are example tests, not properties:

- **Source scan**: no core file outside `dom/` and `vue/` imports `vue` or names `document`, `window`, `navigator`, `localStorage`, `Blob` or `createObjectURL`, and the vendor file lists no ID missing from the design table. **Validates: Requirements 1.2, 12.5.**
- **Package**: `import "@tickertape/core"` resolves from `kit/web`, and `kit/core/src/` is unchanged by this spec's commits. **Validates: Requirements 1.3, 1.4, 18.2.**
- **Fake_Usb on its own**: the chooser cancels; the claim refuses; the cable drops at byte 0, at byte 1 and at the last byte; a slow device waits on the clock; the log lists the calls. **Validates: Requirement 11.3, 11.4, 11.5.**
- **The MUNBYN profile**: name, 80 mm, 576 default, full cutter, `escpos-raster`, `usb`, and that 512 gives a Margin of 64 dots. **Validates: Requirements 4.1, 4.4.**
- **A whole sample**: the sample receipt through `layout`, `render` and the Screen_Printer at 58 mm and 80 mm; the joined Tiles equal `render()`; and `roundTrip(escposDriver, ...)` is `ok`. **Validates: Requirements 6.3, 6.6, 18.1.**
- **Long receipt**: a 5,000 row Bitmap gives three Tiles, none taller than 2,000. **Validates: Requirement 7.4.**
- **Canvas Surface**: with a hand-made recording `document`, one canvas per Tile, the right size, `image-rendering: pixelated`, and the painted pixels equal `bitmapToRgba`. **Validates: Requirements 7.1, 7.6.**
- **Downloader**: with a hand-made `document` and `URL`, a `Blob` is made, a link is clicked and the URL is revoked. **Validates: Requirement 9.6.**
- **Tap on the paper**: with a hand-made event, the `ScreenPrinter` Control's click handler emits `skip`, and `usePrinting` turns it into `finishFeed()` on a Screen_Printer built over a Memory_Surface and a Clock that never settles. **Validates: Requirements 16.14, 20.3.**
- **Reduced motion setting**: `browserReducedMotion` with a hand-made `matchMedia` that returns `matches: true`, `matches: false`, and with no `matchMedia`, and with one that throws. **Validates: Requirement 20.8.**
- **Print now, connect later**: with a fake `usb`, `controlsVisible` before the first print hides `PrinterConnect`; after the first Slip it shows it; an unsupported `env` hides it and shows `BrowserNote`. **Validates: Requirements 6.10, 14.2, 16.5.**
- **Demo build**: `pnpm --filter @tickertape/web demo:build` makes `dist/index.html` with no `src` or `href` that begins with `http`, `https` or `//`. **Validates: Requirements 18.4, 19.5.**
- **Checklist**: `first-real-print.md` exists, is under 60 lines, and holds the words `576`, `512`, `Save print file` and `drawer`. **Validates: Requirement 17.**

## Error handling

Every Transport call returns a result. A throw or a rejection from a device, a library or a Downloader is caught at the call and turned into a Failure_Reason. The raw error is never kept for display. A cancelled chooser is `no-printer-chosen`, which is a state and not an error. `runJob` never throws, and always closes the Transport. A Control shows only the title and the numbered steps of a Failure_Reason. Missing facts show the `notAvailable` line, never `null`, `undefined` or a blank. Saved settings that cannot be read are ignored and replaced by the profile's defaults.

## Assumptions and open points

- **`feedDotsPerSecond` (2400) and `chunkBytes` (4,096) are estimates.** The feed speed is a screen speed chosen for a quick feed, not a printer speed. The owner can change both after the first real print.
- **The tap is for a pointer.** A keyboard user gets the text copy at once and can call `finishFeed` from an app's own control.
- **Finish_Feed does not rewind.** A skipped Job shows the same Slip as an animated one, only sooner.
- **Tearing at a single tear line, partial cuts and large text** are not part of this spec. `stub-additions` has them.
- **The MUNBYN width is 576 or 512.** The default is 576. The owner reads the self-test page and sets it.
- **Ink metres** is the length of the ink dots laid end to end. It is a developer measure for comparing receipts.
- **Date in file names is UTC**, so the name does not depend on the computer's zone.
- **No mirror.** With a USB printer connected, the screen keeps the last Slip and does not follow the printer.
- **Chooser cancel and no match look the same** to WebUSB, so the "show all USB devices" button is a second step.
- **The canvas code is not tested in a real browser.** It is small, it holds no decisions, and the demo and the first real print cover it.
- **`kit/core/package.json` gains an `exports` field.** This is the only change to `kit/core`, and it adds no code.
