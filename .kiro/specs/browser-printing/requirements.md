# Requirements Document

## Introduction

Browser Printing moves the bytes that `raster-encoding` produces. It builds the Transports that `raster-encoding` left out, a screen printer and a USB printer, and the screen controls that sit on top of them. The code lives in `kit/web` (`@tickertape/web`).

- **Screen printer.** A Transport that draws the real dots on the page, feeding the paper out quickly. A tap on the paper finishes the feed at once, and a device that asks for reduced motion gets the receipt with no feed at all. It is the default whenever no printer is connected, so every visitor sees a receipt.
- **USB printer.** A Transport that writes the same bytes to a thermal printer over WebUSB, in Chrome and Edge on desktop and Android. All of it is built and tested against a pretend USB device.
- **Screen controls.** Ten Vue components, each a thin layer over the framework-free core.

`kit/web` has three entries. The core (`@tickertape/web`) imports no Vue and no DOM, so any page can use it. A small DOM entry (`@tickertape/web/dom`) holds the few lines that touch a canvas, a download and `localStorage`. The Vue entry (`@tickertape/web/vue`) holds the components. The screen printer draws through a tiny `Surface` interface, so tests use an in-memory surface.

Reused, not rebuilt, from `kit/core`: `layout`, `render`, `getDriver`, `escposDriver`, `pngDriver`, `roundTrip`, `validateDeviceProfile`, `PROFILE_80MM`, `PROFILE_58MM`, `bodyFont`, and the types `Bitmap`, `Page`, `PrinterProfile`, `DeviceProfile`, `NormalizedDeviceProfile`, `Driver` and `Job`. This spec changes `kit/core` in one place only: it adds an `exports` field to `kit/core/package.json` so that `@tickertape/web` can import `@tickertape/core` by package name. No source file in `kit/core` changes.

Conventions used in this document:

- A dot is one pixel of the printer's print head. A row is one line of dots.
- Print width is `PrinterProfile.paperWidth` in dots (384, 512 or 576). Paper width is the physical paper in millimetres (58 or 80).
- All screen text follows `.kiro/steering/writing-style.md`: British English, short sentences, no em dashes, no exclamation marks, buttons named for what they do, errors that say what happened and then give numbered steps, no raw error text, and never `null`, `undefined` or a blank for a missing fact.
- Fake-device tests prove the code. They do not prove the MUNBYN ITPP047. That is stage 7 of the roadmap.

## Glossary

- **Transport**: Code that moves bytes to a device. It has `open`, `send` and `close`. It never throws. Two exist here: Screen_Printer and Usb_Transport.
- **Screen_Printer**: The Transport that draws a receipt on the page.
- **Usb_Transport**: The Transport that writes to a USB printer through a Usb_Like.
- **Surface**: The tiny interface the Screen_Printer draws through. It has `begin`, `paintTile`, `detach` and `clear`. A canvas Surface is in the DOM entry. A Memory_Surface is in `kit/web/test/`.
- **Slip**: The paper that has come out for one job.
- **Consumed_Bytes**: The bytes a Transport has accepted so far for the current job.
- **Paper_Rows**: The number of rows the ESC/POS decoder reads from the Consumed_Bytes.
- **Tile**: A slice of the Slip of at most Tile_Rows rows, drawn on its own canvas.
- **Tile_Rows**: 2,000.
- **Margin**: The blank paper at the left and at the right of the print width, from the paper width and the profile.
- **Job**: One receipt, from the press of Print receipt to done, failed or no printer chosen.
- **Job_State**: One of `idle`, `drawing`, `sending`, `done`, `failed`, `no-printer-chosen`.
- **Chunk**: A slice of the ESC/POS bytes, at most `chunkBytes` long, written by one `send`.
- **Usb_Like**: The small subset of `navigator.usb` that the code uses. It is injected into the Usb_Transport.
- **Fake_Usb**: The pretend USB device in `kit/web/test/`.
- **Web_Device_Profile**: A core `DeviceProfile` plus a `web` block: `paperMm`, `chunkBytes` and `feedDotsPerSecond`.
- **Print_Width_Setting**: The stored choice of 384, 512 or 576 dots for a device.
- **Storage_Key**: The one `localStorage` key for the printer setting, `tickertape:printer:1`. All pages share it.
- **Screen_Text**: Every string a control shows, held as data in one file.
- **Developer_Ruler**: The length and ink readout for developers. It is off unless an option turns it on.
- **Control**: One of the ten Vue components.
- **Finish_Feed**: The `finishFeed()` call on the Screen_Printer. It makes the drawing jump to the end of the feed. It changes no byte and no Job result.
- **Reduced_Motion**: The device setting `prefers-reduced-motion: reduce`.

## Requirements

### Requirement 1: Package layout

**User Story:** As a developer who wants to print from my own page, I want a core that needs no framework, so that I can use the kit with Vue, with another framework or with none.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep the core in `kit/web/src/` with an entry `@tickertape/web`, the DOM glue in `kit/web/src/dom/` with an entry `@tickertape/web/dom`, and the Vue components in `kit/web/src/vue/` with an entry `@tickertape/web/vue`.
2. THE SYSTEM SHALL make no file in `kit/web/src/` outside `dom/` and `vue/` import `vue` or use `document`, `window`, `navigator`, `localStorage`, `HTMLCanvasElement`, `Blob` or `URL.createObjectURL`, and a test SHALL scan the files and fail on a hit.
3. THE SYSTEM SHALL declare `vue` as an optional peer dependency of `@tickertape/web`, needed only by `@tickertape/web/vue`, and SHALL import `@tickertape/core` by its package name.
4. THE SYSTEM SHALL add an `exports` field to `kit/core/package.json` that maps `.` to `./src/index.ts`, and SHALL change no other file under `kit/core`.
5. THE SYSTEM SHALL need no real printer, no browser and no network to pass any test.
6. THE SYSTEM SHALL list the licence of every new dependency in `NOTICE`.

### Requirement 2: Transport contract and chunks

**User Story:** As a developer, I want every Transport to look the same, so that the screen printer and the USB printer swap without changing the code that prints.

#### Acceptance Criteria

1. THE SYSTEM SHALL define `Transport` with `id`, `open()`, `send(chunk)` and `close()`. `open` SHALL return `{ ok: true }` or `{ ok: false, reason }`, where `reason` is `no-printer-chosen` or a Failure_Reason. `send` SHALL return `{ ok: true }` or `{ ok: false, reason, acceptedBytes }`.
2. THE SYSTEM SHALL define Failure_Reason as `in-use`, `unplugged`, `write-failed`, `wrong-device` or `draw-failed`.
3. THE SYSTEM SHALL NOT let `open`, `send` or `close` throw. WHEN a library or device call throws or rejects, THE SYSTEM SHALL turn it into a Failure_Reason and SHALL NOT keep the raw error for display.
4. THE SYSTEM SHALL provide `splitChunks(bytes, chunkBytes)`, which returns slices in order, each at most `chunkBytes` long and each but the last exactly `chunkBytes` long, whose concatenation equals `bytes`.
5. WHEN `chunkBytes` is not a whole number of 1 or more, or `bytes` is empty, THE SYSTEM SHALL return a failure and no chunks.
6. THE SYSTEM SHALL turn a receipt Bitmap into bytes with `escposDriver` and a normalized copy of the Web_Device_Profile whose `driver` is `escpos-raster`, because `PROFILE_80MM` and `PROFILE_58MM` name the `png` driver.

### Requirement 3: Job state machine

**User Story:** As a developer, I want one small pure function that says where a job is, so that the screen can never claim a print finished when it did not.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `initialJob()` and `step(state, event)` as pure functions with no clock, no I/O and no random values.
2. THE SYSTEM SHALL define the events `start`, `drawn` (with the chunk count, 1 or more), `chunkAccepted`, `chunkRefused` (with a Failure_Reason), `drawFailed`, `chooserCancelled` and `openFailed` (with a Failure_Reason).
3. THE SYSTEM SHALL move `idle` to `drawing` on `start`, `drawing` to `sending` on `drawn`, and `drawing` to `failed` on `drawFailed`.
4. THE SYSTEM SHALL keep a count of accepted chunks and the total in `sending`, add one on each `chunkAccepted`, and move to `done` only WHEN the count reaches the total.
5. THE SYSTEM SHALL move `sending` to `failed` on `chunkRefused` or `openFailed`, and to `no-printer-chosen` on `chooserCancelled`.
6. THE SYSTEM SHALL treat `done`, `failed` and `no-printer-chosen` as terminal. WHEN any event arrives in a terminal state, THE SYSTEM SHALL return that same state unchanged. A new job starts from `initialJob()`.
7. WHEN an event is not allowed in the current state, THE SYSTEM SHALL return the state unchanged and SHALL NOT throw.
8. THE SYSTEM SHALL NOT reach `done` from any event sequence unless it saw `start`, then `drawn` with a count of N, then exactly N `chunkAccepted` events and no `chunkRefused`, `openFailed` or `chooserCancelled`.

### Requirement 4: Device profiles and settings

**User Story:** As the owner with a real printer on the way, I want the printer described as data and its print width stored as a setting, so that I can change 576 to 512 without touching code.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `munbyn-itpp047` as a Web_Device_Profile built on `PROFILE_80MM`, with `driver` set to `escpos-raster`, `transport` set to `usb`, a `full` cutter, `paperMm` of 80, and a default print width of 576 dots.
2. THE SYSTEM SHALL provide `generic-58mm` as a Web_Device_Profile built on `PROFILE_58MM` with the same `driver`, `transport` and cutter, and `paperMm` of 58.
3. THE SYSTEM SHALL provide `withPrintWidth(profile, dots)`, which returns a copy whose `printer.paperWidth` and `printer.printHeadWidth` both equal `dots`, for `dots` of 384, 512 or 576. For any other value it SHALL return a failure naming `printWidth`.
4. THE SYSTEM SHALL give every Web_Device_Profile a `chunkBytes` (default 4096) and a `feedDotsPerSecond` (default 2400, about 300 mm of paper a second at 8 dots per mm, see Requirement 20). The design SHALL say that both defaults are estimates.
5. THE SYSTEM SHALL pass every Web_Device_Profile, with its `web` block removed, through `validateDeviceProfile` without failure, for each allowed print width.
6. THE SYSTEM SHALL save the printer setting under the one Storage_Key `tickertape:printer:1` (the `1` is the version of the saved shape), shared by the site, the Story dispenser and the Morning Paper. It SHALL NOT use a key per app. (Changed in morning fix 1e; it was `<appName>:device`.)
7. THE SYSTEM SHALL save only the Print_Width_Setting, `paperMm` and the profile name, as JSON, through an injected `StorageLike` with `getItem` and `setItem`.
8. WHEN nothing is saved, or the saved text is not valid JSON, or a saved value is not allowed, THE SYSTEM SHALL load the profile's own defaults. It SHALL NOT throw and SHALL NOT show the saved text.
9. WHEN `setItem` throws, THE SYSTEM SHALL keep the setting for the session and carry on.
10. WHEN the paper or the print width changes on any page, THE SYSTEM SHALL save it at once, with no Save or Apply step. THE SYSTEM SHALL read the saved setting again at each print, and on the browser's `storage` event, so a page that was already open in another tab uses the new value the next time it prints.
11. WHEN the Storage_Key holds nothing and an older per-page key holds a usable setting, THE SYSTEM SHALL copy that setting to the Storage_Key. It SHALL try `paper:device` (the Morning Paper) first and `stories:device` (the Story dispenser) second. THE SYSTEM SHALL then remove both older keys, so only the Storage_Key stays.
12. THE SYSTEM SHALL say in the README's dev section that `localStorage` belongs to one origin, so the three dev servers (ports 5173, 5174 and 5175) do not share the setting, and the published site and the release preview, which serve all three pages from one origin, do.

### Requirement 5: Paper from consumed bytes

**User Story:** As a visitor, I want the paper on screen to match what has really been sent, so that a stalled print does not look finished.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `paperFromBytes(bytes, consumed, profile)`, which returns the Bitmap that the ESC/POS decoder reads from the first `consumed` bytes, with at most `consumed` bytes read.
2. THE SYSTEM SHALL cut the consumed bytes at the last complete command, and WHEN the last Band is only partly consumed, THE SYSTEM SHALL rewrite that Band's row count to the whole rows it has and read it.
3. THE SYSTEM SHALL read the cut bytes with `escposDriver.decode` and a copy of the profile whose `cutter` is `none`, so that a job that has not reached its cut still decodes.
4. WHEN `consumed` is too small to hold `ESC @` and the profile's drawer bytes, THE SYSTEM SHALL return no rows.
5. THE SYSTEM SHALL return Paper_Rows that never decrease as `consumed` grows, never exceed the height of the whole Bitmap, and equal that height WHEN `consumed` equals the length of the bytes.
6. THE SYSTEM SHALL return rows that equal the top rows of the whole Bitmap dot for dot.
7. WHEN the bytes cannot be read, THE SYSTEM SHALL return a failure and SHALL NOT throw.

### Requirement 6: The on-screen printer

**User Story:** As a visitor with no printer, I want to press a button and watch a receipt come out, so that I can see what Tickertape does.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `createScreenPrinter({ surface, profile, clock, reducedMotion })`, where `reducedMotion` is optional (Requirement 20.7), that returns a Transport with `id` of `screen`.
2. THE SYSTEM SHALL make the Screen_Printer the Transport in use WHEN no printer is connected.
3. THE SYSTEM SHALL draw the dots that `render()` made, read back through the ESC/POS decoder from the bytes it was sent. It SHALL NOT draw from any other source.
4. WHEN `send` takes a Chunk, THE SYSTEM SHALL add it to the Consumed_Bytes, work out the Paper_Rows, and then show new rows in steps of at most 16 rows. Before each step it SHALL wait `rows / feedDotsPerSecond` seconds on the injected Clock, except WHERE Requirement 20 removes the wait. `send` SHALL return `{ ok: true }` only after the rows of that Chunk are showing.
5. THE SYSTEM SHALL NEVER show more rows than the Paper_Rows of the Consumed_Bytes. WHEN no more bytes arrive, THE SYSTEM SHALL stop the paper.
6. WHEN the whole job has been sent, THE SYSTEM SHALL show the whole Slip.
7. WHEN the bytes cannot be read, THE SYSTEM SHALL return `{ ok: false, reason: "draw-failed", acceptedBytes }` and stop the paper where it is.
8. WHEN `open` is called, THE SYSTEM SHALL clear the Surface and the Consumed_Bytes, and return `{ ok: true }`.
9. THE SYSTEM SHALL provide `tearOff()`, which works only WHEN the paper has stopped, either because the job is done or because it failed. It SHALL call `surface.detach()` once and tell the `onTear` listeners. Tearing a Slip that is still feeding SHALL change nothing.
10. THE SYSTEM SHALL show a receipt on screen before any prompt to connect a printer, and THE SYSTEM SHALL make Print receipt do something every time it is pressed.
11. THE SYSTEM SHALL read the paper feed speed from `feedDotsPerSecond` in the Web_Device_Profile.

### Requirement 7: Dot-exact drawing, margins and tiles

**User Story:** As a visitor, I want the paper on screen to look like the paper that comes out, with crisp dots and the blank edges, so that I can trust the preview.

#### Acceptance Criteria

1. THE SYSTEM SHALL draw each dot as a whole number of screen pixels, with no blur. The canvas SHALL use `image-rendering: pixelated` or an equivalent.
2. THE SYSTEM SHALL provide `paperGeometry(widthDots, paperMm, dotsPerMm, availableDevicePixels)`, which returns the integer `scale` (1 or more), `marginLeftDots`, `marginRightDots` and `paperWidthDots`. The scale SHALL be the largest whole number whose scaled paper width fits the available pixels, or 1 WHEN even 1 does not fit.
3. THE SYSTEM SHALL set each Margin to `floor((paperMm * dotsPerMm - widthDots) / 2)` dots, and to 0 WHEN that is negative. For an 80 mm paper at 8 dots per mm and a print width of 576 the Margin is 32 dots. For a 58 mm paper and a print width of 384 it is 40 dots.
4. THE SYSTEM SHALL split a Slip into Tiles of at most Tile_Rows rows, with `tileCount(rows)` equal to `ceil(rows / 2000)`.
5. THE SYSTEM SHALL provide `tileBitmap(bitmap, index)`, whose Tiles joined in order equal the Bitmap dot for dot.
6. THE SYSTEM SHALL draw no canvas taller than Tile_Rows rows, so that a phone's canvas limit is never reached.
7. THE SYSTEM SHALL provide `bitmapToRgba(bitmap, rows)`, which returns black for ink and white for paper, one pixel per dot.

### Requirement 8: Text copy for screen readers

**User Story:** As a visitor who uses a screen reader, I want the words of the receipt, so that I do not need to see the dots.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep a hidden text copy of the receipt, from the `plainText` of the laid-out `Page`, one line per row.
2. THE SYSTEM SHALL hide the canvas Tiles from assistive technology (`aria-hidden="true"`) and SHALL make the text copy available to it, hidden from sight only.
3. WHEN the Page has no text, THE SYSTEM SHALL use the Screen_Text line `receiptNoText`.
4. THE SYSTEM SHALL keep the text copy whole and the same WHEN the feed is quick, WHEN the feed is finished by Finish_Feed and WHEN Reduced_Motion skips the feed. The text copy SHALL be ready before the first row of paper shows.

### Requirement 9: Saving a PNG and saving the bytes

**User Story:** As a visitor, I want to keep my receipt as a picture, and as the owner I want to keep the exact printer bytes, so that a bad print can still be tried another way.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `savePng(bitmap, deps)`, which encodes the receipt with `pngDriver` and hands the bytes to an injected `Downloader`, named `tickertape-<date>-<paperMm>mm.png`.
2. THE SYSTEM SHALL provide `saveBytes(bytes, deps)`, which hands the exact ESC/POS bytes of the job to the `Downloader`, named `tickertape-<date>-<paperMm>mm.escpos`.
3. THE SYSTEM SHALL write `<date>` as `YYYY-MM-DD` in UTC from an injected `Date`.
4. THE SYSTEM SHALL save bytes that are equal, byte for byte, to what the Usb_Transport would send, and that decode to the receipt Bitmap.
5. WHEN the Downloader throws, THE SYSTEM SHALL return a failure with the Failure_Reason `write-failed` and SHALL NOT throw.
6. THE SYSTEM SHALL make the browser Downloader in the DOM entry make a `Blob`, click a temporary link and free the object URL.

### Requirement 10: Developer ruler

**User Story:** As a developer, I want a readout of paper length and ink, so that I can judge how long and how heavy a receipt is. A visitor never needs it.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `rulerReading(bitmap, rows, dotsPerMm)`, which returns `lengthCm` equal to `rows / dotsPerMm / 10` and `inkMetres` equal to the number of ink dots in the first `rows` rows times `1 / dotsPerMm` millimetres, in metres.
2. THE SYSTEM SHALL take `dotsPerMm` from the profile. At 203 dpi that is about 8 dots per mm.
3. THE SYSTEM SHALL return a reading that does not decrease as `rows` grows.
4. THE SYSTEM SHALL keep the Developer_Ruler off by default. It SHALL show only WHEN an option named `developerRuler` is `true`. Apps SHALL NOT set that option in production, and the demo SHALL set it only in a development build.
5. THE SYSTEM SHALL show lengths with one decimal place and ink with two, and SHALL say plainly WHEN a reading is not available.

### Requirement 11: The pretend USB device

**User Story:** As a developer with no printer, I want a fake USB device that can fail in the ways a real one does, so that every failure state is tested before the hardware arrives.

#### Acceptance Criteria

1. THE SYSTEM SHALL define `UsbLike` with `getDevices`, `requestDevice`, `addEventListener` and `removeEventListener` for `connect` and `disconnect`, and `UsbDeviceLike` with `vendorId`, `productId`, `configuration`, `open`, `selectConfiguration`, `claimInterface`, `transferOut` and `close`. These SHALL be the only members of `navigator.usb` that the code uses.
2. THE SYSTEM SHALL inject a `UsbLike` into the Usb_Transport and SHALL NOT read `navigator` in the core.
3. THE SYSTEM SHALL provide a Fake_Usb in `kit/web/test/` that records every call and every byte written, and that can be told to: cancel the chooser; refuse the claim; drop the cable after N bytes; accept slowly (each `transferOut` waits on an injected clock); and list known devices before any chooser.
4. WHEN the Fake_Usb is told to drop the cable after N bytes, THE SYSTEM SHALL make it accept exactly the bytes up to N, then reject every later `transferOut` and fire a `disconnect` event.
5. THE SYSTEM SHALL test the Fake_Usb on its own, so that a fault in it is found before it hides a fault in the transport.

### Requirement 12: Finding the printer

**User Story:** As a visitor with a USB printer, I want the right device picked without a long list, so that connecting takes one step.

#### Acceptance Criteria

1. THE SYSTEM SHALL first look at `getDevices()` and reuse a device the browser already allows, WITHOUT showing a chooser.
2. THE SYSTEM SHALL rank devices in this order: a device with an interface of class 0x07 (printer), then a device whose vendor ID is in the vendor list, then any other device.
3. WHEN `getDevices()` gives no usable device, THE SYSTEM SHALL call `requestDevice` with the filters `{ classCode: 0x07 }` followed by one `{ vendorId }` filter for each listed vendor.
4. WHEN the visitor asks to see all devices, THE SYSTEM SHALL call `requestDevice` with no filters, and use the device the visitor picks.
5. THE SYSTEM SHALL keep the vendor IDs as data in `kit/web/src/usb-vendors.ts`, with the maker, a note on the evidence, and a comment that the IDs are best-known and not proven. The list SHALL hold the IDs named in the design and no ID without a source.
6. THE SYSTEM SHALL find the OUT endpoint on the first interface of class 0x07 that has one, and otherwise on the first interface that has a bulk OUT endpoint. WHEN there is none, THE SYSTEM SHALL fail with `wrong-device`.
7. THE SYSTEM SHALL NOT rely on a vendor ID for the MUNBYN ITPP047, whose ID may be its own or an Epson one.

### Requirement 13: Sending over USB and failing well

**User Story:** As a visitor, I want a failed print to say so, and a cancelled prompt to be a quiet choice, so that I am never told a print worked when it did not.

#### Acceptance Criteria

1. THE SYSTEM SHALL open the device, select its configuration if none is selected, claim the interface and then send the Chunks in order, each only after the previous `transferOut` has returned.
2. THE SYSTEM SHALL treat a Chunk as accepted only WHEN `transferOut` returns status `ok` and `bytesWritten` equal to the Chunk length.
3. THE SYSTEM SHALL end a job as `done` only WHEN the last Chunk was accepted.
4. WHEN a `transferOut` rejects, returns a status other than `ok`, writes fewer bytes than the Chunk, or WHEN the device fires `disconnect`, THE SYSTEM SHALL return `{ ok: false, reason: "unplugged" }` for a lost device and `write-failed` otherwise, with the bytes accepted so far, and the job SHALL end as `failed`.
5. WHEN the claim is refused, THE SYSTEM SHALL return `in-use`, so that the visitor reads that something else on this computer is using the printer, with numbered steps.
6. WHEN the chooser is cancelled, THE SYSTEM SHALL return `no-printer-chosen`. THE SYSTEM SHALL NOT treat it as a failure, show an error for it or write it to the console.
7. THE SYSTEM SHALL close the device after the last Chunk and after any failure, and SHALL NOT throw when it cannot.
8. THE SYSTEM SHALL write the bytes in the order given and lose none, even WHEN the device accepts slowly.
9. THE SYSTEM SHALL keep the device for the session and reconnect it through `getDevices()` after a `connect` event.

### Requirement 14: Unsupported browsers

**User Story:** As a visitor whose browser cannot print, I want to see my receipt and one plain line about what can print, so that I do not feel I broke something.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `detectSupport(env)`, which returns `canPrint: true` only WHEN `env.usb` is present and `env.isSecureContext` is `true`.
2. WHEN `canPrint` is `false`, THE SYSTEM SHALL use the Screen_Printer, show the `browserNote` line and hide `PrinterConnect`.
3. THE SYSTEM SHALL NOT show an error, a warning colour or a failed state for an unsupported browser.
4. THE SYSTEM SHALL make the `browserNote` line say that Chrome and Edge on a computer or an Android phone can print.

### Requirement 15: Screen text as data

**User Story:** As an app author, I want every screen word in one file, so that I can change the wording without reading the components.

#### Acceptance Criteria

1. THE SYSTEM SHALL hold every string a Control shows in `kit/web/src/text.ts` as plain data, with no string written in a component.
2. THE SYSTEM SHALL provide `mergeText(overrides)`, which returns the defaults with each given key replaced, and ignores a key that does not exist.
3. THE SYSTEM SHALL provide `fillText(template, values)`, which replaces each `{name}` with its value. WHEN a value is missing, THE SYSTEM SHALL use the Screen_Text line `notAvailable` and SHALL NOT leave a `{name}`, `null`, `undefined` or a blank.
4. THE SYSTEM SHALL hold, as the default British English text, exactly the strings in the design under "Screen text".
5. THE SYSTEM SHALL make every default string, every error title and every error step pass the writing-style rules that a test can check: no em dash, no en dash, no `!`, no `null`, no `undefined`, no `Error`, no `Exception`, and none of the US spellings in the test's list.
6. THE SYSTEM SHALL give each Failure_Reason an error with a title that says what happened and a list of steps. Each step SHALL be a full sentence, and the Controls SHALL number them.

### Requirement 16: The ten Controls

**User Story:** As an app author, I want ready-made controls, in an order that tells me which matter most, so that I can take the first six and stop.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide these Vue components in `@tickertape/web/vue`, in this priority order, which is also the cut order with the last cut first: `ScreenPrinter`, `PrintButton`, `PrinterConnect`, `PrinterStatus`, `BrowserNote`, `ErrorNotice`, `SavePng`, `SaveBytes`, `PaperPicker`, `DevRuler`.
2. THE SYSTEM SHALL state that the first six are the safe minimum, in `kit/web/README.md` and in the design.
3. THE SYSTEM SHALL write each Control as a Vue `defineComponent` with a render function and no template, so that it needs no compiler.
4. THE SYSTEM SHALL keep each Control to forwarding props and events. Every decision about what to show SHALL be made by a plain function in the core: `controlsVisible`, `statusView`, `errorView`, `connectView` and `rulerView`.
5. THE SYSTEM SHALL make `PrinterConnect` show only WHEN a receipt has appeared and the browser can print. Before that it SHALL render nothing.
6. THE SYSTEM SHALL make `PrintButton` label `printButton`, WHEN no job is running, and make it disabled while a job is `drawing` or `sending`.
7. THE SYSTEM SHALL make `PrinterStatus` show one of the five lines `statusIdle`, `statusPrinting`, `statusDone`, `statusFailed` or `statusNoPrinter`.
8. THE SYSTEM SHALL make `ErrorNotice` show the title and the numbered steps of a Failure_Reason, and nothing from the original error.
9. THE SYSTEM SHALL make `SavePng` and `SaveBytes` show only WHEN a Slip exists, and make `SavePng` offer a download only WHEN the paper has stopped.
10. THE SYSTEM SHALL make `PaperPicker` offer 58 mm and 80 mm paper and the three print widths, emit a `change` event, and save the choice through the settings of Requirement 4.
11. THE SYSTEM SHALL make `DevRuler` render nothing unless `developer` is `true`.
12. THE SYSTEM SHALL test the Controls without a DOM. The decisions SHALL be tested as plain functions, and each Control SHALL be rendered to a string with `@vue/server-renderer` for every state the design lists.
13. THE SYSTEM SHALL emit no `null`, `undefined` or empty button label in any rendered state.
14. THE SYSTEM SHALL make `ScreenPrinter` emit `skip` on a tap or click on the paper, and `usePrinting` SHALL expose `finishFeed`, which calls Finish_Feed on the Screen_Printer when it is the Transport in use. The tap SHALL add no button and no Screen_Text line.

### Requirement 17: The first-real-print checklist

**User Story:** As the owner on Wednesday evening, I want a short checklist, so that the first real print either works or tells me the next thing to try.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `kit/web/docs/first-real-print.md`, no longer than one page.
2. THE SYSTEM SHALL say in it what to check on the printer's self-test page, and how to read the print width from it as 576 or 512 dots.
3. THE SYSTEM SHALL say in it how to set the width with the `PaperPicker`, or in the saved setting, and name the Storage_Key.
4. THE SYSTEM SHALL say in it the first thing to try WHEN the print is garbage: check the width, then the driver, then the drawer bytes.
5. THE SYSTEM SHALL say in it that the cheapest fallback is Save print file, and what to do with the file.
6. THE SYSTEM SHALL say in it that the fake-device tests do not prove the MUNBYN ITPP047.

### Requirement 18: Reuse, dependencies and portability

**User Story:** As a maintainer, I want the new package to add little and to rebuild nothing, so that stage 3 stays small.

#### Acceptance Criteria

1. THE SYSTEM SHALL call `layout`, `render`, `getDriver`, `escposDriver`, `pngDriver`, `roundTrip` and `validateDeviceProfile` from `@tickertape/core`, and SHALL NOT copy or reimplement them.
2. THE SYSTEM SHALL change no file under `kit/core/src/` and no test under `kit/core/test/`.
3. THE SYSTEM SHALL add `vue` and `@vue/server-renderer` (tests only), `vite` (demo only) and `fast-check` to `kit/web/package.json`, with `vue` as a peer dependency of the Vue entry, and no dependency that needs a native build.
4. THE SYSTEM SHALL fetch nothing from a CDN when the product runs. Every asset SHALL be bundled.
5. THE SYSTEM SHALL return the same dots and the same bytes for the same document, profile and settings every time.

### Requirement 19: The demo page

**User Story:** As a visitor to the repository, I want one page where a click feeds a receipt out on screen, so that I can see the kit work without a printer.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `kit/web/demo/index.html` and `kit/web/demo/main.ts`, built with Vite, with a `demo:build` script in `kit/web/package.json`.
2. THE SYSTEM SHALL print a sample receipt through the Screen_Printer with one click on Print receipt.
3. THE SYSTEM SHALL show Connect a printer only after the receipt has appeared, and only in a browser that can print.
4. THE SYSTEM SHALL use the ten Controls from `@tickertape/web/vue`, with `DevRuler` shown only in a development build.
5. THE SYSTEM SHALL build with no `src` or `href` that points to another site, and a test SHALL scan the built `index.html` for that.
6. THE SYSTEM SHALL save its settings under the app name `tickertape-demo`.
7. THE SYSTEM SHALL let a tap on the demo's paper finish the feed, and SHALL give the Screen_Printer the device's Reduced_Motion setting through `browserReducedMotion`.

### Requirement 20: A quick feed, a tap to finish it, and reduced motion

**User Story:** As a visitor who wants to read a story, I want the paper to come out fast, to finish it with one tap if I am impatient, and to see no animation if my device asks for none, so that the feed never stands between me and the words.

#### Acceptance Criteria

1. THE SYSTEM SHALL set the default `feedDotsPerSecond` of `munbyn-itpp047` and `generic-58mm` to 2400, which is about 300 mm of paper a second at 8 dots per mm. A story of 1,250 words, the longest shelf, SHALL finish feeding in 4 seconds or less on both profiles at their default print widths. The design SHALL say that 2400 is an estimate chosen for the screen and not the speed of a real printer.
2. THE SYSTEM SHALL provide `finishFeed()` on the Screen_Printer. It SHALL return a boolean.
3. WHEN `finishFeed()` is called while a Job is feeding, THE SYSTEM SHALL stop waiting at once, show every row that the Consumed_Bytes pay for, and show the rows of every later Chunk as it arrives, with no wait, for the rest of that Job. A step that is waiting on the Clock SHALL NOT delay the jump.
4. THE SYSTEM SHALL NOT show more rows than the Paper_Rows of the Consumed_Bytes, even after `finishFeed()` (Requirement 6.5 still holds).
5. THE SYSTEM SHALL NOT change any byte, any `send` result, `consumedBytes()` or the final Job_State because of `finishFeed()`. The Slip that is showing at the end SHALL equal, dot for dot, the Slip of a Job that was not skipped.
6. WHEN no Job is feeding, because none has opened, the paper has stopped (done or failed) or the feed was already finished, THE SYSTEM SHALL return `false` from `finishFeed()` and change nothing. A skip SHALL apply to the current Job only, and `open()` SHALL clear it.
7. THE SYSTEM SHALL accept an optional `reducedMotion` function in `createScreenPrinter`, read at each `open()`. WHEN it returns `true`, THE SYSTEM SHALL run that Job as if `finishFeed()` had been called at its start: it SHALL NOT call `clock.sleep`, and it SHALL show the rows of each Chunk as that Chunk arrives, in one paint for each Tile touched. The bytes and the Job result SHALL be the same as for an animated Job.
8. WHEN `reducedMotion` is not given, THE SYSTEM SHALL animate. THE SYSTEM SHALL read the device setting only in the DOM entry, through `browserReducedMotion`, which returns `true` only WHEN `matchMedia("(prefers-reduced-motion: reduce)").matches` is `true`, and `false` WHEN `matchMedia` is missing or throws.
9. THE SYSTEM SHALL wire the tap and the setting through the Controls as Requirement 16.14 and `usePrinting` say. WHEN a USB printer is the Transport in use, `finishFeed` SHALL return `false` and do nothing.
10. THE SYSTEM SHALL keep the hidden text copy of Requirement 8 whole in every one of these cases (Requirement 8.4).

## Roadmap answers and where they are met

| Roadmap answer | Requirement |
| --- | --- |
| Stage 3: the screen printer draws the real dots from `render()`, in whole screen pixels | 6.3, 7.1 |
| Stage 3: it is a Transport, so it never runs ahead of the bytes | 6.4, 6.5, 20.4 |
| Stage 3: long receipts are split into tiles for phones | 7.4, 7.6 |
| Stage 3: a hidden text copy is kept for screen readers | 8.1 to 8.4 |
| Stage 3: a cm and ink ruler is for developers only | 10.4 |
| Stage 3: the core has no Vue | 1.2, 1.3 |
| Stage 3: USB is found by class and known makers' IDs, then any device | 12.1 to 12.4 |
| Stage 3: a cancelled chooser means no printer chosen | 13.6 |
| Stage 3: a cable pulled halfway marks the job failed | 13.4 |
| Stages 5 and 9: the feed is quick | 4.4, 20.1 |
| Stages 5 and 9: one tap on the paper finishes the feed at once | 20.2, 20.3, 20.5, 20.6, 20.9, 16.14 |
| Stages 5 and 9: the bytes and the job result are not changed by the tap | 20.5 |
| Stages 5 and 9: reduced motion shows the receipt with no animation | 20.7, 20.8, 19.7 |
| Stages 5 and 9: the hidden text copy for screen readers stays | 8.4, 20.10 |
