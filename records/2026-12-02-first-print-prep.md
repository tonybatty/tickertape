# Run record: first print prep

Date: 2 December 2026, overnight
Branch: `prep/first-print`, from `master` at `e2cce13`. Not merged into `master`.
Spec: `.kiro/specs/printer-check/`

## Result

Research note, printer check page, checklist and spec are done. `pnpm test` on `master` at `e2cce13` gave 400 files and 2571 tests. On this branch it gave 405 files and 2602 tests, all passing. `pnpm check:build` was not run on its own. The same build runs inside `kit/web/test/check.build.test.ts`. Nothing here has run on the real printer.

## What was built

- `docs/research/munbyn-itpp047-usb.md`: what is known, with a link for each fact.
- `kit/web/check/`: `check.ts` (the decisions), `main.ts` (the page), `index.html`, `vite.config.ts`. Run with `pnpm check:dev`, at `http://127.0.0.1:5199/`.
- `kit/web/docs/first-print-checklist.md`: the steps for Wednesday.
- Optional fields on the `UsbLike` types in `kit/web/src/usb-like.ts`, and on the fake device in `kit/web/test/fake-usb.ts`, so the report can show subclass, protocol and names. Nothing else in kit source changed.
- Five test files named `check.*` in `kit/web/test/`, with 31 tests.

## Key facts found

- No page lists the ITPP047's USB maker ID, product ID, class or endpoints. They are unknown until the check page reads them.
- 80 mm paper, 72 mm print width and 203 DPI are on MUNBYN's product page. 576 dots is arithmetic from those. 512 is not mentioned for this model.
- The printer says it is based on ESC/POS. Its command list page returned 403 and was not read.
- It can pose as an Epson TM-m30 to Square, through MUNBYN's Windows setup tool. Whether the USB maker ID changes is unknown.
- Windows holds receipt printers with its own driver, and Chrome then fails to open them. Linux's `usblp` can hold them. Both are reported for other makers' printers.

## What surprised us

- The core does not export a font Face, so `drawText` cannot be called from outside. The ruler gets its text from `layout` and `render` and copies it in with `blit`.
- A partial cut in the middle of a receipt decodes to one Bitmap with a cut row, not to two receipts.

## Guesses that remain

- 64 blank rows (8 mm) after each slip for the cutter is an estimate. The checklist asks Tony to measure it.
- `GS V 0`, `GS V 1` and `GS V 66 0` are Epson commands. Whether this printer obeys each is unknown until the cut tests are seen.
- Whether the printer clips or wraps a 576 dot row when it is 512 dots wide is unknown. Epson says the extra is not printed.

## For Tony

- The check page and its ruler are the first real test of the printer. Do the checklist in order.
