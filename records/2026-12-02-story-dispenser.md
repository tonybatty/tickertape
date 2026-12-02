# Run record: story-dispenser

Date: 2026-12-02
Branch: `feature/story-dispenser` (not merged)
Spec: `.kiro/specs/story-dispenser/` (requirements and design untouched)

## Result

All 16 top-level tasks and their sub-tasks are ticked. `pnpm test` (typecheck, then vitest) passed before every commit. The browser test opens the built page in headless Chromium, clicks `Print a 5 minute story` once and finds a receipt: a canvas with black dots, and a text copy that holds a library story's title. `pnpm --filter ./apps/stories build` writes `apps/stories/dist/` with `index.html`, `sw.js`, `manifest.webmanifest`, the icons and one script and one stylesheet.

| | Test files | Tests |
| --- | --- | --- |
| Before this run (master merged into the branch, with the task 1 package tests) | 354 | 2,372 |
| After this run | 376 | 2,452 |

The Morning Paper's browser tests run in the same `pnpm test` and pass.

## What was built

In `apps/stories/`:

- `src/choose.ts`, `shelves.ts`, `tap.ts`, `settings.ts`, `settle.ts`, `theme.ts`, `text.ts`: the plain functions. No decision is made in a component.
- `src/receipt/`: `parts.ts`, `paragraphs.ts`, `format.ts`, `index.ts`. The receipt uses `masthead`, `dropCap`, `ornament`, `stub`, `textLine` and `blankLine`, with the everyday skin.
- `src/ui/`: `Dock`, `OfferNotice` and `FailureNotice` as render functions. No `.vue` file.
- `src/app.ts`: the root component. `src/main.ts`: the real storage, the one `Math.random`, the DOM scrolling and the worker.
- `vite/plugin.ts`, `vite/stories-module.ts`, `vite.config.ts`: the virtual `virtual:stories` module (stories chosen in Node, word counts worked out there), the stamped page, `sw.js` and the manifest.
- `public/icons/`: a one-bit ghost, made by `scripts/make-icons.ts`.
- `test/browser/dispenser.browser.test.ts`: eleven browser tests (print one story, the Offer, skip the feed, reduced motion, reading first, laptop, no repeats, reload, offline, version and way home, keys).

Outside `apps/stories/`:

- `kit/deploy/package.json` has an `exports` field with `.` and `./browser`, and `kit/deploy/src/browser.ts` is the browser entry (no `node:fs` code). The app's Vite config aliases `@tickertape/deploy` to it. The Morning Paper's root files `deploy-entry.ts` and `deploy-browser-entry.ts` and its `tsconfig.json` and `vitest.config.ts` mappings are left in place, and `apps/brief` is untouched. Once the Morning Paper moves to the `exports` field, those two root files and the mappings can go.
- `.github/workflows/ci.yml` has one more step: `pnpm --filter ./apps/stories exec playwright install --with-deps chromium-headless-shell`, before the Morning Paper's step and `pnpm test`. `publish.yml` is not touched. It needs the same step before its test step, or the browser tests fail there.
- `NOTICE` names the Story dispenser's use of `playwright`.

## Tasks and commits

| Task | Commit |
| --- | --- |
| 1 Package, CI step, deploy exports | `b69ac15` |
| Merge of master (Morning Paper) | `6df1a06` |
| 2 to 5 Shelves, text, choosing, queue, settings | `0984557` |
| 6 and 7 Receipt helpers, receipt, golden images | `9ec0951` |
| 8 and 9 Scroll sum, palette, style, components | `66144fa` |
| 11 Plugin, config, clock, icons | `194e78b` |
| 12 to 14 Root component, browser glue, browser and build tests | `d0b3b85` |
| 15 and 16 Record, final check | the commit that holds this file |

## What the property tests caught

- Properties 14 and 17 failed on long random stories. A `textLine` takes at most 2,000 characters of text, and the first paragraph's rest, or any later paragraph, can be longer. The receipt now sets a paragraph over 1,800 characters as several `textLine` parts with no blank line between them (`chunkParagraph` in `src/receipt/paragraphs.ts`). No word changes. Requirement 6.3 does not say this, so it is a deviation from the spec text, kept to the rule that no story is trimmed.
- Property 1, as first written, forgot that the last story is kept out of a Round's start, so a ghost story that was printed last is not forced. The test was corrected to say so. The code follows Requirement 5.3.

## What surprised us

- Vite 5 bundles `vite.config.ts` and cannot load a workspace package of TypeScript source, and `--configLoader runner` does not exist in 5. The files in `apps/stories/vite/` import the kit and the story library by relative path, with a comment saying why. The code in `src/` imports by package name.
- The root `vitest.config.ts` alias `@tickertape/deploy` is a prefix match, so `@tickertape/deploy/browser` cannot be imported under vitest. The app imports `@tickertape/deploy` and aliases it to the browser entry in its own Vite config.
- Vitest sets `NODE_ENV` to `test`, so a build made by the tests was not a production build and did not register the worker. The build helper sets `NODE_ENV` to `production` for the length of the build.
- `vite preview` sends `Vary: Origin`. The worker's precached files then do not match the page's module requests, and the offline test got 504. The test server sets `preview.cors` to `false`. GitHub Pages sends no such header. The worker itself is the deploy build's and was not changed.
- The spec's receipt text test lists the stub before the credit line. Requirement 6.2 puts the credit line first, and the receipt follows the requirement.

## Anything cut, and anything not checked

- Nothing was cut. Every test task was built.
- The real printer, real USB and the look on a real phone were not tested.
- The golden images `apps/stories/test/golden/story-58mm.png` and `story-80mm.png` were written once with `UPDATE_GOLDEN=1`. The 58 mm image was looked at: the masthead, title, byline, translator, awaiting-review line, drop cap with the quotation mark in front, ornaments, credit line and stub are there and nothing is cut. The 80 mm image was not looked at.
- The length of the longest story's feed was not measured. The feed uses the screen printer's own speed.

## Stories in the builds on the day

| Shelf | Local build | Ghost stories | Dark tales | Release build |
| --- | --- | --- | --- | --- |
| 1 minute | 10 | 0 | 6 | 0 |
| 3 minutes | 10 | 3 | 4 | 0 |
| 5 minutes | 10 | 5 | 1 | 0 |

No story is reviewed yet, so a release build holds none and every shelf is empty. `pnpm stories:check --release` fails for that reason, and the publish workflow would stop. The app does not crash on this: a tap answers with `This build has no stories yet.` Shelf 1 has no ghost story, and shelf 5 has one dark tale, below the four wanted.

## Open points

- The key names are settled: the kit saves the device choice as `stories:device`, and the app saves `stories.settings` and `stories.seen`. The `Keys` browser test checks that every key starts with `stories`.
- A first paragraph over 600 characters is still split after the cap block (the `dropCap` piece takes at most 600). A larger limit in the piece would remove the split. That is a change to the component-library spec.
- The page shows the line `Pick how long you have. A story comes out of the slot.` twice before the first tap: once in the page header, as Requirement 10.5 asks, and once in the Paper_Area, as Requirement 7.7 asks.
