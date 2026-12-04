# Design: Printer settings in plain view

## Parts

- `kit/web/src/known-printers.ts`: `KNOWN_PRINTERS`, `printerKey(vendorId, productId)`, `lookupPrinter(device)`, `loadChoice(storage, key)` and `saveChoice(storage, key, choice)`. Pure; storage is injected.
- `kit/web/src/usb-transport.ts`: an optional `device` so a held device is reused.
- `kit/web/src/vue/use-printing.ts`: `connectOnly(anyDevice)` sets `printer` (`{ name, key, known, paperMm? }`), applies a known or remembered paper with `setPaper`, and sets `needsPaper` for an unknown printer. `print()` while `needsPaper` is true does not print; it keeps the question open. `widthTest()` prints the strip.
- `kit/web/src/vue/PrinterRow.ts`: the row. `PrinterConnect` shows from the first paint when `canPrint`.
- `kit/web/src/text.ts`: the new words.

## One shared setting (morning fix 1e)

`kit/web/src/settings.ts` holds one key, `tickertape:printer:1`, and the migration from `paper:device` and `stories:device` (see browser-printing design). The site now passes `browserStorage()` to `usePrinting`, so it reads and writes the key too. `usePrinting` re-reads the key at each print and on the `storage` event. The memory per printer (`tickertape.printer.<vendor:product>`) has no app name, so it was already shared and needs no migration. `localStorage` is per origin, so the cross-page check runs on the assembled release pages, where one server serves all three.

## Correctness properties

1. **One list.** No other file holds a USB vendor and product pair for a named printer. _Requirement 3.1._
2. **Known sets paper.** A fake device with a listed pair or name gives paper 80 and 576 and the line "Recognised: MUNBYN ITPP047, 80 mm". _Requirements 3.2, 3.3._
3. **Unknown asks.** A fake device with an unlisted pair shows the question, and Print sends nothing until a paper is chosen. _Requirement 4.1._
4. **Remembered.** After the choice, the same pair connects with no question. _Requirement 4.3._
5. **Bad storage.** Throwing or junk storage gives the question. _Requirement 4.4._
6. **Visible at first paint.** The Connect button shows before any print on each page when `usb` exists, and does not when it does not. _Requirement 1.1._
