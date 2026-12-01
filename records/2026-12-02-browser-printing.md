# Run record: browser-printing

Date: 2026-12-02
Branch: `feature/browser-printing`
Spec: `.kiro/specs/browser-printing/` (requirements and design untouched)

## Result

All 19 top-level tasks and their sub-tasks are ticked. `pnpm test` (typecheck, then vitest) passed at the end: 172 test files, 1115 tests. `pnpm --filter @tickertape/web demo:build` succeeds, the built `index.html` loads one script from `./assets/` and has no address pointing to another site, and `git status --short` lists no build folder (`kit/web/demo/dist` is ignored).

| | Test files | Tests |
| --- | --- | --- |
| Before this stage (total minus `kit/web`) | 124 | 837 |
| After this stage | 172 | 1115 |
| Of which `kit/web` | 48 | 278 |

The before row is computed as the final total minus the `kit/web` run (`pnpm exec vitest run kit/web`). It was not measured on the parent commit.

## What was built

The package `@tickertape/web` in `kit/web/`:

- Core in `kit/web/src/`: job machine, Transport contract and chunk splitter, device profiles, saved settings, browser support check, screen text as data, paper read from the bytes consumed, geometry, tiles, ruler, reader text, saving, `Screen_Printer`, `runJob`, `Surface`, USB types, vendor list and device finder, USB Transport.
- Vue Controls in `kit/web/src/vue/`, in priority order: `ScreenPrinter`, `PrintButton`, `PrinterConnect`, `PrinterStatus`, `BrowserNote`, `ErrorNotice`, `SavePng`, `SaveBytes`, `PaperPicker`, `DevRuler`, plus `usePrinting`.
- DOM glue in `kit/web/src/dom/`, the fake USB device `kit/web/test/fake-usb.ts`, the checklist `kit/web/docs/first-real-print.md`, and the demo page in `kit/web/demo/`.

The only change under `kit/core` is the `exports` field in `kit/core/package.json`.

## Tasks and commits

| Task | Commit |
| --- | --- |
| 1 Package setup | `e1953e7` |
| 2 Job machine, Transport, chunks | `1ee1fa7` |
| 3 Profiles, settings, browser check | `8be4103` |
| 4 Screen text as data | `1c48b9c` |
| 5 Checkpoint | `4e7613e` |
| 6 Paper from the bytes | `3a8c6e8` |
| 7 Geometry, tiles, ruler, reader text, saving | `08f2396` |
| 8.1, 8.2 Screen_Printer, runJob, Surface | `96d7389` |
| 8.3, 8.4 Quick feed, reduced motion | `346da89` |
| 9 UsbLike types, Fake_Usb | `f201275` |
| 10 Vendor list, device finder | `35b02ed` |
| 11, 12 USB Transport, checkpoint | `664a7fc` |
| 13 Views, Vue Controls, README | `8bbf2ac` |
| 14, 15 DOM glue, checklist | `996ad05` |
| 16 Demo page | `9fd3e95` |
| 17 Coverage check | `8b795e4` |
| 18, 19 Record, final checkpoint | the commit that adds this file |

## Property 31: feed time of a 1,250 word story

Measured by `kit/web/test/screen.story.property.test.ts` (100 stories per profile, the figures are printed by the test). Two runs gave slightly different ranges because the stories are random.

| Profile | Rows | Seconds |
| --- | --- | --- |
| `munbyn-itpp047`, 576 dots (80 mm) | 5,152 to 5,536 | 2.15 to 2.31 |
| `generic-58mm`, 384 dots (58 mm) | 7,552 to 8,080 | 3.15 to 3.37 |

The test passed, so the 2400 limit and the test were not changed. These are simulated feed seconds from the screen printer's clock, not seconds on paper.

## What the property tests caught

Not recorded during the build, so nothing is claimed here.

## Not tried

- The canvas, download and `navigator.usb` code ran only against stand-ins. Nothing was tried in a real browser.
- The fake-device tests do not prove the MUNBYN ITPP047. The checklist in `kit/web/docs/first-real-print.md` is for that.

## Cut

Nothing from the task list.
