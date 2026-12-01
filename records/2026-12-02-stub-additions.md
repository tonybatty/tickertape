# Run record: stub-additions

Date: 2026-12-02
Branch: `feature/stub-additions`, from `master` at `54a855e`. Not merged.
Spec: `.kiro/specs/stub-additions/` (requirements and design untouched)

## Result

All 13 tasks and their sub-tasks are ticked. Task 13 passed: `pnpm test` (typecheck, then vitest), `pnpm gallery:todo`, `git status --short` shows no `kit/core/out/`, and `git diff --stat master` lists only files named in design.md, "Files that change" (five were added to that list after review).

| | Test files | Tests |
| --- | --- | --- |
| Before this run (master at `54a855e`) | 236 | 1989 |
| After this run | 306 | 2223 |

`pnpm gallery` writes the four component gallery PNGs, unchanged. `pnpm gallery:todo` writes `kit/core/out/gallery/todo-58mm.png` (384 x 456 dots) and `todo-80mm.png` (576 x 432 dots). The folder is ignored by git. The two to-do goldens were checked by eye: the text is large, every word is whole, the long title wraps inside the stub, and a dashed line sits above the first stub and between the stubs.

## What was built

- `textLine` takes `size` 1 or 2. Size 2 is the body face drawn at double size by the existing `scale` of `drawText`. No font was added. `metrics` takes a scale.
- `cut` takes `style`: `full`, `partial` or `tear`. A tear is an 8-dot Row of the Tear_Line and no command. A partial cut is refused by `layout` unless the profile says `partialCut: true`.
- `PrinterProfile.partialCut`, false by default. `validateDeviceProfile` refuses it with no cutter and sets it for `cutter: "partial"`. `MUNBYN_ITPP047` and the other kit/web profiles keep it false.
- `Job.cuts`, the Mid_Cut `GS V 66 0` (`MID_CUT`), its decoding into `partialCutRows`, the `roundTrip` check, and `cutMarks` and `partialCutRows` in `kit/core/src/raster/cut-marks.ts`.
- The `stub` piece: `big`, an optional `code`, titles up to 60 characters that it wraps itself, and `bigStubColumns` worked out by `metrics` with a scale.
- The to-do gallery: `kit/core/scripts/todo-document.ts`, `render-todo-gallery.ts`, `pnpm gallery:todo`, two goldens.
- kit/web: `stubAtRow`, `removeRows`, `tapRow` in `stubs.ts`; `setCutMarks`, `tearPoints` and `tearOffAt` on the Screen_Printer; `Surface.trim`; `runJob` fills `Job.cuts` and reports `cuts` in `onReady`; `paperFromBytes` reads the four-byte Mid_Cut; the `ScreenPrinter` Control tears off the stub under a tap and has one `Tear off stub n of m` button for each stub; the demo has a `Print to-do stubs` button.

## Tasks and commits

| Task | Commit | Test files | Tests |
| --- | --- | --- | --- |
| 1 partialCut flag | `0f7ded6` | 239 | 2001 |
| 2 Large text | `9eb4dbd` | 243 | 2012 |
| 3 Cut styles | `76da731` | 247 | 2026 |
| 4 Checkpoint, 5 Mid_Cut and cut marks | `a2d900a` | 253 | 2041 |
| 6 Checkpoint, 7 Prerequisites, 8 Big stub | `0192d19` | 256 | 2052 |
| 9 To-do gallery | `c36ec1e` | 258 | 2064 |
| 10 Screen printer tears one stub | `9a42ef7` | 264 | 2076 |
| 11 Control and demo | `a068db1` | 267 | 2082 |
| 12 This record | see `git log` | 267 | 2082 |
| Merge of master, review fixes, 13 | see `git log` | 306 | 2223 |

Each of the 13 properties in the design has a test tagged `// Feature: stub-additions, Property N`, at 100 runs or more.

## What the property tests caught

- **Property 1** found that a size-2 line on paper narrower than one size-2 cell (a 6-dot content width in the layout arbitraries) placed an item outside the Content_Width. The existing bounds property found it too. Such a line now keeps size 1.
- **Property 4** caught a mistake in its own reference document, not in the code.
- The old properties of receipt-layout and raster-encoding failed once `size` and `style` were generated at random, because they describe documents without them. See the first item below.

## Files outside the design's list

These existing files changed, and the design's "Files that change" list did not name them. It does now (added after review):

1. `kit/core/test/support/arbitraries.ts` (test support). The only change is in `partAt`: for `textLine.size` and `cut.style` it generates `fc.constant(option.default)` (`1` and `"full"`) and skips the normal option handling. Why: Property 11 of receipt-document requires the shared generator to produce every option of every part, so random `size` and `style` would reach the older properties, such as "each text item is one line tall", which describe documents without them. At their defaults these options change no Page, so no existing generated value changed. Their other values have their own tests.
2. `kit/web/src/dom/canvas-surface.ts`. `Surface` has a new required `trim`, so the canvas Surface needed one, or the build fails.
3. `kit/web/src/vue/use-printing.ts`. It is the only caller of `runJob` that holds the Screen_Printer, so it calls `setCutMarks` from `onReady`. It also gives `stubs` (`tearPoints`, `tearOffAt`) to the Control, and takes a document or a function of the profile, so the demo expands the to-do stubs for the paper in use.
4. `kit/web/src/vue/index.ts`. It exports the types `StubPrinter` and `PaperFacts` of the Control.
5. `kit/web/demo/demo.ts`. It holds the demo's flow, so the second Printing and `addTodoButton` live there. The design names `kit/web/demo/main.ts`, which only calls them.

## Other decisions

- **The button labels are in a new `STUB_TEXT` in `kit/web/src/text.ts`**, not in `SCREEN_TEXT`. `text.unit.test.ts` checks that `SCREEN_TEXT` equals the table in the browser-printing design, string for string, and a new key there would break it.
- **A torn stub is redrawn with `clear`, then `paintTile` for every Tile, then `trim`.** The canvas Surface paints only rows that are new since its last call, so it cannot redraw a changed Tile in place.
- **`tearPoints()` gives rows as the paper shows them now**, less the rows of stubs already torn above. So `stubAtRow` works on a tap row directly, and every point is at most `shownRows()`.
- **`stubColumns` now calls `metrics`** too. Its value is unchanged. The sizes test asks that `sizes.ts` holds no `Math.floor(STUB_DOTS`, which the old `stubColumns` did.
- **The device key.** The spec does not name the device setting key anywhere, so nothing here changed for the move to `<appName>:device` in `54a855e`.

## What Tony should know

- **Every stub tears off alone.** The to-do document now has a tear line above the first stub as well as below each one (fixed after review). A test tears at the first tear line on the screen printer and checks the section is the first stub, "Milk". Both to-do goldens were regenerated once with `UPDATE_GOLDEN=1` for this and checked by eye.
- **`GS V 66 0` is still a guess** until a real print. `MUNBYN_ITPP047` keeps `partialCut` false, so nothing can be cut through as shipped.
- **Mixed bold in a size-2 line** shows gaps between the runs in `plainText`, because each item is written from its own first cell, as the design says. No characters are lost. The stub's lines are a single run, so it does not happen there.

## Not done

Nothing.
