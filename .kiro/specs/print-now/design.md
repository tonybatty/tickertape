# Design: Print now

## How the apps print today

Both apps use `usePrinting` in `kit/web/src/vue/use-printing.ts`. `print()` draws on the Screen_Printer unless a printer was connected. `connect()` builds a USB transport with `createUsbTransport`, whose `open()` calls `findDevice` in `kit/web/src/usb-find.ts`: it uses `getDevices()` first and asks the Chooser (`requestDevice`) when nothing is known. `runJob` always closes the transport at the end. The Screen_Printer uses a `Clock` (timers) and no animation frame.

## Changes

**`kit/web/src/usb-find.ts` and `usb-transport.ts`.** `findDevice` and `createUsbTransport` take `chooser?: boolean` (default true). With `chooser: false`, `findDevice` returns `no-printer-chosen` when `getDevices()` finds nothing, and never calls `requestDevice`.

**`kit/web/src/print-now.ts`** (a small shared helper, exported by `@tickertape/web`):

- `wantsPrintNow(search)`: true only when `print` equals `now`.
- `withoutPrintNow(href)`: the path, the query without `print=now`, and the hash.
- `createPrintNow()`: returns `start({ address, history, run })`. A closure flag makes it run `run` once. It calls `history.replaceState` in a `finally` after `run`. It does nothing when the address has no Print_Now.
- `shelfFromSearch(search)`: 1, 3 or 5, else 5.

**`usePrinting().printNow()`.** It builds a USB transport with `anyDevice: true, chooser: false` and runs the job. If the state is not `done`, it sets `fallbackNote` and runs `printOnScreen()`. It sets `usb = null`, so the device is closed and the button behaves as before. No frame or visibility event is awaited, so the bytes go out as soon as `runJob` has laid out the document.

**Morning Paper.** `usePaper().printNow()` awaits `opened` (feeds fetched or settled, preview built), calls `rebuild()` and then `printing.printNow()`. `main.ts` calls it through `createPrintNow()` at the module level. `App.ts` shows the Fallback_Note with the class `tt-browser-note`.

**Story dispenser.** `StoriesAppOptions` gains `printNow?: { shelf: Shelf; start(run): Promise<boolean> }`. On mount the app calls `start` with a run that picks the story for the shelf (the first offered choice if the shelf offers), and prints it with `printing.printNow()`. The shelf buttons stay as before. `main.ts` passes the option only when the address has Print_Now.

## Correctness properties

1. **Exactly once.** For any number of starts in one page, the printer receives one document. _Requirements 1.1, 1.2, 4.1._
2. **Parameter reading.** `wantsPrintNow` is true for `print=now` and false for every other value or none. `shelfFromSearch` is 1, 3 or 5 for those values and 5 otherwise. _Requirements 1.3, 1.5._
3. **Allowed printer first.** When `getDevices()` lists a printer, the bytes go to it, the Screen_Printer is not used and there is no Fallback_Note. _Requirements 2.1, 2.5._
4. **No Chooser.** For any set of devices, `requestDevice` is never called in Print_Now. _Requirement 2.2._
5. **Fallback.** With no allowed printer, or a failing one, the Screen_Printer prints and the Fallback_Note shows, and the note has no digits and no error text. _Requirements 2.3, 2.4._
6. **No animation frame.** With a fake environment where `requestAnimationFrame` never fires, `printNow` with an allowed printer still finishes. _Requirements 3.1, 3.2._
7. **Release.** The device is closed after the job, on success and on failure. _Requirement 3.3._
8. **Clean address.** `withoutPrintNow` removes `print=now` only and keeps other parameters and the hash. Starting again at the cleaned address does nothing. _Requirements 4.2, 4.3._
9. **No change without the parameter.** Without Print_Now no print starts, `getDevices` is not called and the rendered page is the same as before. _Requirement 5.1._
10. **Empty shelf.** When the shelf is empty, the first offered choice prints. _Requirement 1.4._

## Tests

Unit tests with the fake USB of `kit/web/test/fake-usb.ts` (no network). One Playwright test per app drives real Chromium with a fake `navigator.usb` (no allowed printer): the note shows, the receipt is on the screen printer and the address is cleaned.
