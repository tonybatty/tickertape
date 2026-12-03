# Implementation Plan: Printer sound, off by default

Tests come before the code they test. Run `pnpm test` at every checkpoint. Commit by explicit path.

## Tasks

- [x] 1. Write `kit/web/test/sound-params.unit.test.ts`, `kit/web/test/printer-sound.unit.test.ts` and `kit/web/test/sound-hooks.unit.test.ts`, and update `vue.screen-printer.stubs.unit.test.ts`, `vue.screen-printer.tap.unit.test.ts`, `press.control.unit.test.ts` and `press.css.unit.test.ts` for the plate. _Requirements 1 to 4._
- [x] 2. Add `sound-params.ts`, `vue/printer-sound.ts`, `PRESS_TEXT` words, the `onStep` option, the `usePrinting` hook, the plate in `ScreenPrinter.ts` and its CSS. _Requirements 1 to 5._
- [x] 3. Checkpoint: run `pnpm test`.
- [x] 4. Recount spec folders, take the pictures into `records/images/round6/sound/`, append `## Printer sound` to `records/2026-12-03-round-6.md`. _All._

## Task dependency graph

```json
{
  "1": [],
  "2": ["1"],
  "3": ["2"],
  "4": ["3"]
}
```
