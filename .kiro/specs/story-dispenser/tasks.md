# Implementation Plan: Story Dispenser

## Overview

All code goes in `apps/stories/` (TypeScript). Source is in `apps/stories/src/`, the Vite plugin in `apps/stories/vite/`, scripts in `apps/stories/scripts/`, and tests in `apps/stories/test/`. The app imports the kit by package name: `@tickertape/core`, `@tickertape/web`, `@tickertape/story-library` and `@tickertape/deploy`. It changes no file in `kit/`, `story-library/` or `site/`.

Order of work: check what the kit and library already give, set up the package and the CI step, then the plain functions one by one (shelves and text, choosing, the queue, settings, the receipt, the scroll sum and the palette), then the components, then the build plugin, then the browser tests (written first) together with the root component, then a run of the browser tests, then the record.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: story-dispenser, Property N: ...` tag on each. A test is named after its property. Only the file in `apps/stories/test/browser/` uses a browser, and it uses no network (Requirement 17.4). Every other test runs in Node with no DOM.

Every test task is required. Within each task the test sub-tasks come first and sit in the same wave as, or an earlier wave than, the code they check. Commit after each top-level task, when `pnpm test` passes. Nothing is marked optional.

Run `pnpm test` from the repo root for every checkpoint. The first run after `pnpm install` needs the browser file: `pnpm exec playwright install chromium-headless-shell` (on CI, `pnpm exec playwright install --with-deps chromium-headless-shell`, added in task 1.4). If the root cannot find `playwright` because only `apps/stories` depends on it, write `pnpm --filter ./apps/stories exec playwright install ...` instead, here, in the CI step and in its test. That one command downloads the browser, and nothing in a test does.

## Tasks

- [x] 1. Check the ground, then set up the package
  - [x] 1.1 Write the package tests
    - File: `apps/stories/test/package.unit.test.ts`: `apps/stories/package.json` has the name `@tickertape/app-stories`, the scripts `dev`, `build`, `preview` and `test`, and lists `@tickertape/core`, `@tickertape/web`, `@tickertape/story-library` and `@tickertape/deploy` as `workspace:*`, and `vue`, `vite`, `playwright`, `fast-check` and `@vue/server-renderer` somewhere; `index.html` holds the text `Story dispenser`, the line `Pick how long you have. A story comes out of the slot.`, one `data-build-version` element with the token `%BUILD_VERSION%`, one `<div id="app">`, and no `src` or `href` that starts with `http` or `//`; no `.vue` file exists under `apps/stories/` (outside `node_modules`)
    - _Requirements: 1.1, 1.2, 1.3, 1.7_

  - [x] 1.2 Check the preconditions and set up the package
    - Check these exist, and stop and say which is missing if one does not: `@tickertape/story-library` exporting `loadStories`, `Story`, `Shelf`, `SHELVES` and `SHELF_MINUTES` (`story-library/src/index.ts`); `@tickertape/web` with `usePrinting`, the Controls, `mergeText`, `fillText`, `GENERIC_58MM` and `browserReducedMotion`, `browserStorage`, `browserEnv` in its `dom` entry (`kit/web/src/`); `@tickertape/deploy` exporting `viteSettings`, `readBuildVersion`, `stampPage`, `storiesForBuild`, `isReleaseBuild`, `settingsKey`, `emitWorker`, `registerWorker`, `manifestFor`, `appBase`, `withBase` and `siteLink`; `@tickertape/story-library/release-plugin` exporting `storyLibraryRelease`; `kit/core/src/index.ts` exporting `componentParts`, `contextFor`, `everydaySkin`, `expand` and `standardRegistry`; `pnpm stories:check --release` in the root `package.json`. Run `loadStories({ release: false })` once in a script and check it returns at least one story on shelf 5
    - Read `kit/web/src/vue/` to find how `usePrinting` takes a document, a surface and a clock and what it returns, and `kit/deploy/src/worker.ts` for the `emitWorker` config (`{ app, base, version, files }`). Check that `kit/web/src/settings.ts` makes the device key `<appName>:device` (so `stories:device`); if it is still `tickertape:stories:device`, stop and report, because the orchestrator's kit change must be on master before this build starts. Write what you found in the commit message of this task
    - Fill `apps/stories/package.json` (scripts `dev: vite`, `build: vite build`, `preview: vite preview`, `test: vitest run`; `dependencies` for `vue` and the four workspace packages as `workspace:*`; `devDependencies` for `vite`, `playwright`, `fast-check`, `@vue/server-renderer`, `typescript` and `vitest`, with `vue` and `vite` at the versions `kit/web/package.json` uses). Fill `tsconfig.json` (include `src`, `test`, `vite`, `scripts`, `vite.config.ts`). Write `index.html` as the test describes. Add `playwright` to `NOTICE` if `NOTICE` lists the other bundled dependencies
    - Run `pnpm install`, commit the updated `pnpm-lock.yaml`, then `pnpm exec playwright install chromium-headless-shell`. If the install fails or a package has no types, stop and say why
    - _Requirements: 1.1, 1.2, 1.7, 17.2, 18.4, 18.5_

  - [x] 1.3 Write the CI test
    - File: `apps/stories/test/ci.unit.test.ts`: read `.github/workflows/ci.yml` as text. It holds the line `pnpm exec playwright install --with-deps chromium-headless-shell`, after `pnpm install --frozen-lockfile` and before `pnpm test`. The test does not read the publish workflow, which belongs to the deploy build
    - _Requirements: 17.3_

  - [x] 1.4 Add the browser install step to CI
    - In `.github/workflows/ci.yml`, add `- run: pnpm exec playwright install --with-deps chromium-headless-shell` straight before `- run: pnpm test`. Change nothing else in the file
    - The publish workflow needs the same step before its test step. The orchestrator adds it, because that workflow belongs to the deploy build (`.kiro/specs/deploy-workflow/`). This task does not touch it
    - _Requirements: 17.3_

- [x] 2. Shelves and screen text
  - [x] 2.1 Write the tests
    - File: `apps/stories/test/shelves.unit.test.ts`: `nearestShelf(1, [3, 5])` is 3; `nearestShelf(3, [1, 5])` is 1; `nearestShelf(5, [1, 3])` is 3; `nearestShelf(3, [])` is null; `from` is never returned; `SHELF_BUTTONS` has the shelves 1, 3, 5 in order, and its shelves and minutes equal `SHELVES` and `SHELF_MINUTES` of `@tickertape/story-library`. **Validates: Requirements 2.1, 4.4**
    - File: `apps/stories/test/text.property.test.ts`: for every string in `SCREEN_TEXT` and `OVERRIDES` of `src/text.ts`, after its slots are filled with sample values, there is no `—`, `–` or `!`, and no `null`, `undefined` or `NaN`; every button label (the three shelf labels and each Choice label) starts with `Print`; the three shelf labels are exactly `Print a 1 minute story`, `Print a 3 minute story` and `Print a 5 minute story`. **Property 21: The words follow the style rules. Validates: Requirements 2.1, 16.1, 16.2**
    - _Requirements: 2.1, 4.4, 16.1, 16.2_

  - [x] 2.2 Write `shelves.ts` and `text.ts`
    - `apps/stories/src/shelves.ts`: `SHELF_BUTTONS`, `nearestShelf`, with `// shortcut: the shelves are copied here as numbers so that the library's runtime code stays out of the browser bundle; the unit test keeps them equal to the library's`
    - `apps/stories/src/text.ts`: `SCREEN_TEXT` with every string of Requirements 2 to 4, 7, 12 and 13 (the shelf labels, `darkLabel` (`Dark tales`), `darkOn`, `darkOff`, the Offer titles, `choiceDark`, `choiceAny`, `emptyHint`, `settingsTitle`, `backHome`, `failureTitle`, `failureSteps`, `awaitingReview`), and `OVERRIDES` for `mergeText` (`statusIdle`, `statusDone`). Use `fillText` for slots
    - _Requirements: 2.1, 3.1, 3.7, 4.2, 4.3, 4.6, 6.2, 7.7, 12.5, 13.3, 16.1_

- [x] 3. Choosing a story
  - [x] 3.1 Write the tests
    - File: `apps/stories/test/helpers/arbitraries.ts`: `arbStory`, `arbLibrary`, `arbMemory`, `arbRandom` as the design describes. File: `apps/stories/test/helpers/stories.ts`: `makeStory(overrides)` and a fixed small library
    - File: `apps/stories/test/choose.pool.property.test.ts`: **Property 1: A story comes from the Pool** and **Property 6: An empty Pool gives an Offer and no story**. **Validates: Requirements 3.3, 3.4, 4.1, 5.1, 5.2**
    - File: `apps/stories/test/choose.rounds.property.test.ts`: **Property 2: A round prints every story once**, **Property 3: A new round never repeats the last story**, with a Pool of one story giving that story every time. **Validates: Requirements 5.3, 5.4**
    - File: `apps/stories/test/choose.memory.property.test.ts`: **Property 4: A print changes one shelf's Memory and nothing else** (deep-freeze the inputs before the call) and **Property 5: The same inputs give the same result**. **Validates: Requirements 5.5, 5.6, 5.7**
    - File: `apps/stories/test/choose.offer.property.test.ts`: **Property 7: No dead buttons** and **Property 8: The Offer follows the rules of the roadmap**, with a fixed example library that has no dark tale on shelf 1 (a tap on 1 gives the Offer `There is no dark tale that short.` with first Choice the nearest shelf that has a dark tale), and a property that a Round prints ghost stories before dark tales. **Validates: Requirements 4.2, 4.3, 4.4, 4.6, 4.7, 4.9**
    - File: `apps/stories/test/choose.library.unit.test.ts`: with `loadStories({ release: false })`, every shelf with the switch on gives a story and no Offer. The test names its premise (every shelf has at least four dark tales in the dark-tales library) and its failure message says which fact changed. **Validates: Requirement 4.9**
    - _Requirements: 3.3, 3.4, 4.1 to 4.9, 5.1 to 5.7_

  - [x] 3.2 Write `choose.ts`
    - `apps/stories/src/choose.ts`: `ShelfMemory`, `Memory`, `emptyMemory`, `Choice`, `Offer`, `Outcome`, `offerFor` and `chooseStory`, as the design says. Types of `Story` and `Shelf` come in with `import type`. Take Offer titles and Choice labels from `text.ts`. No `Math.random`, no clock, no storage, no DOM
    - _Requirements: 3.3, 3.4, 4.1 to 4.9, 5.1 to 5.7_

- [x] 4. The queue
  - [x] 4.1 Write the tests
    - File: `apps/stories/test/tap.property.test.ts`: for random sequences of taps and job endings, a tap with no job running gives `{ start }` and queues nothing; a tap during a job gives `{ queue, finishFeed: true }`; after the job ends, `afterJob` names the last shelf tapped during it, and nothing when none was; a failed job ends the same way. **Property 9: The last tap wins. Validates: Requirements 2.3, 2.4**
    - _Requirements: 2.3, 2.4_

  - [x] 4.2 Write `tap.ts`
    - `apps/stories/src/tap.ts`: `nextAfterTap`, `afterJob`, as the design says
    - _Requirements: 2.3, 2.4_

- [x] 5. Settings and Memory
  - [x] 5.1 Write the tests
    - File: `apps/stories/test/helpers/fake-storage.ts`: a `FakeStorage` with `getItem`, `setItem`, `keys()` and an option to throw on either call
    - File: `apps/stories/test/settings.roundtrip.property.test.ts`: **Property 10: Settings round-trip under their own keys**. The fake's keys after any run are a subset of `stories.settings` and `stories.seen`, and a foreign key put in the fake first is untouched. **Validates: Requirements 3.5, 11.1, 11.2, 11.3**
    - File: `apps/stories/test/settings.untrusted.property.test.ts`: **Property 11: Bad stored values give defaults and never throw** (random strings, JSON of the wrong shape, wrong version, non-boolean `darkTales`, numeric ids, a storage whose calls throw, and `undefined` storage) and **Property 12: A loaded Memory holds only live ids**. **Validates: Requirements 3.2, 5.8, 11.4, 11.5**
    - File: `apps/stories/test/settings.keys.unit.test.ts`: `SETTINGS_KEY` is `stories.settings` and `SEEN_KEY` is `stories.seen`, both made with `settingsKey` from `@tickertape/deploy`; the saved text of a fixed Memory equals the example in the design, character for character. **Validates: Requirements 11.1, 11.2**
    - _Requirements: 3.2, 3.5, 5.8, 11.1 to 11.5_

  - [x] 5.2 Write `settings.ts`
    - `apps/stories/src/settings.ts`: `StorageLike`, `Settings`, `SETTINGS_KEY`, `SEEN_KEY`, `loadSettings`, `saveSettings`, `loadMemory`, `saveMemory`. Every read is checked (parse, shape, version, string ids, ids that are on that shelf in `stories`). Every storage call is in a `try`. `Memory` and `emptyMemory` come from `choose.ts`
    - _Requirements: 3.2, 3.5, 5.8, 11.1 to 11.5_

- [x] 6. Receipt helpers
  - [x] 6.1 Write the tests
    - File: `apps/stories/test/receipt.paragraphs.property.test.ts`: **Property 16: Splitting the first paragraph loses nothing** (random paragraphs with and without sentence ends, quotation marks, long words; limits from 20 to 700) and the unit cases: a paragraph within the limit is whole; a cut after `.`, `!` and `?`, and after one followed by a closing quote; a cut at the last space when there is no sentence end; `paragraphsOf("a\n\nb")` is `["a", "b"]`. **Validates: Requirements 6.3, 6.6**
    - File: `apps/stories/test/receipt.format.unit.test.ts`: `formatWords(0)` is `0`, `999` is `999`, `1000` is `1,000`, `1250` is `1,250`; `bylineOf` with and without a translator; the stub note is `Ghost story, 5 min`, `Dark tale, 5 min` or `Story, 1 min`; the longest masthead title, tagline, stub title, code and note are within 40, 60, 24, 24 and 30 characters. **Validates: Requirements 6.2, 6.8**
    - _Requirements: 6.2, 6.3, 6.6, 6.8_

  - [x] 6.2 Write `paragraphs.ts` and `format.ts`
    - `apps/stories/src/receipt/paragraphs.ts`: `paragraphsOf`, `splitFirstParagraph`, with `// shortcut: the dropCap piece takes at most 600 characters, so a longer first paragraph is split after the cap block; a larger limit in the piece would remove the split`
    - `apps/stories/src/receipt/format.ts`: `formatWords`, `bylineOf`, `taglineOf`, `stubOf` (title, code, note), `creditOf`. `formatWords` does not use `Intl`. `stubOf` reads the story's `words` field and never counts (Requirement 1.8)
    - _Requirements: 6.2, 6.3, 6.6, 6.8_

- [x] 7. The receipt
  - [x] 7.1 Write the tests
    - File: `apps/stories/test/helpers/reading-text.ts`: `readingText(page)` by the rule in the Glossary (the same rule as the component-library's), and `wordsOf(text)`
    - File: `apps/stories/test/receipt.words.property.test.ts`: **Property 13: The receipt keeps every word, in order** for random stories at 384, 512 and 576 dots, and for every story of `loadStories({ release: false })` at 58 mm and 80 mm. **Validates: Requirements 6.3, 6.4, 6.6, 6.7**
    - File: `apps/stories/test/receipt.report.property.test.ts`: **Property 14: Nothing is cut or dropped**, for the library at both papers and for random printable stories. **Validates: Requirement 6.5**
    - File: `apps/stories/test/receipt.parts.property.test.ts`: **Property 15: The receipt uses the pieces, in the agreed order** and **Property 17: Text stays inside the pieces' limits**, including the failure case for a story that is not valid (title not text), which returns `ok: false` and does not throw. **Validates: Requirements 2.6, 6.1, 6.2, 6.8, 6.11**
    - File: `apps/stories/test/receipt.determinism.property.test.ts`: **Property 18: The same story prints the same dots**, with `layout` and `render` from `@tickertape/core`. **Validates: Requirement 6.10**
    - File: `apps/stories/test/receipt.text.unit.test.ts`: the plain text of a laid-out fixed story holds `Tickertape`, `A 5 minute story`, the title, `by `, `Story ticket`, `1,042 words` and `1887 edition. Public domain.` in that order. **Validates: Requirement 6.2**
    - File: `apps/stories/test/receipt.golden.test.ts`: a fixed fake story (a title, an author, a translator, three paragraphs, the first starting with a quotation mark) at `PROFILE_58MM` and `PROFILE_80MM`, compared dot for dot with `checkGolden` from `kit/core/test/raster/golden.helpers.ts`, goldens in `apps/stories/test/golden/`. **Validates: Requirements 6.1, 6.9, 6.10**
    - _Requirements: 2.6, 6.1 to 6.11_

  - [x] 7.2 Write `parts.ts` and `index.ts`
    - `apps/stories/src/receipt/parts.ts`: `receiptParts(story)` in the order of the design
    - `apps/stories/src/receipt/index.ts`: `buildReceipt(story, printer)`: `contextFor`, then `expand` with `componentParts(everydaySkin)` and `standardRegistry`, with no `limits` change and no length budget; a failure of either returns `{ ok: false, message }` with a plain message and never throws
    - _Requirements: 2.6, 6.1 to 6.11_

  - [x] 7.3 Make the golden images
    - Run `UPDATE_GOLDEN=1 pnpm vitest run apps/stories/test/receipt.golden.test.ts` once, to write the two PNGs in `apps/stories/test/golden/`. This is the only time `UPDATE_GOLDEN=1` is used in this spec
    - Open each PNG and check by eye: the masthead, the title, the byline, the drop cap, the ornaments and the stub are all there, nothing is cut off, and the quotation mark stands in front of the cap letter. If a picture is wrong, fix the receipt and write the PNG again, never the check. Then run the golden test without `UPDATE_GOLDEN`
    - _Requirements: 6.1, 6.7, 6.9, 6.10_

- [x] 8. The scroll sum and the palette
  - [x] 8.1 Write the tests
    - File: `apps/stories/test/settle.property.test.ts`: **Property 19: The paper scrolls to the top of the receipt**, with the unit cases: a receipt already `gap` pixels from the top of the screen gives the same scroll; a receipt 500 pixels down gives `scrollTop + 500 - gap`; a result below 0 is 0. `settleTop` takes `{ receiptTop, scrollTop, gap }` and no area. **Validates: Requirements 8.2, 8.6**
    - File: `apps/stories/test/theme.property.test.ts`: **Property 20: Every pair of colours reads**, with the unit cases `contrast("#000000", "#ffffff")` is 21 and `contrast(c, c)` is 1, and a check that the hex values read from `src/style.css` equal `PALETTE`. **Validates: Requirement 10.4**
    - _Requirements: 8.2, 8.6, 10.4_

  - [x] 8.2 Write `settle.ts` and `theme.ts`
    - `apps/stories/src/settle.ts`: `settleTop`
    - `apps/stories/src/theme.ts`: `PALETTE` (a dark purple-black page, a slightly lighter machine, a warm off-white ink, an orange accent, a button colour and its ink), `contrast`, `TEXT_PAIRS`. Write `apps/stories/src/style.css` with the rules of the design (Machine, Paper_Area, Dock, Slot, switch, buttons, focus ring, reduced motion). The page scrolls as normal: no `overflow` and no fixed height on the Machine or the Paper_Area, and padding at the end of the Machine for the Dock (Requirement 7.8) using these hex values. Every control is at least 44 by 44 pixels. No `url(` that is not a data URI, no `@import`
    - _Requirements: 7.2, 7.3, 8.2, 9.5, 10.1 to 10.4, 10.6, 10.7_

- [x] 9. The components
  - [x] 9.1 Write the tests
    - File: `apps/stories/test/ui.render.property.test.ts`: render `Dock` (switch on and off), `OfferNotice` (each reason, with and without Choices, with random labels) and `FailureNotice` with `@vue/server-renderer`. **Property 22: Rendered states hold no null and no dead button. Validates: Requirements 2.1, 2.3, 3.1, 16.3**
    - File: `apps/stories/test/ui.dock.unit.test.ts`: the Dock HTML has the Slot with `aria-hidden="true"` before the switch and the buttons; the switch has `role="switch"` and `aria-checked` equal to the prop; the three buttons are in the order 1, 3, 5, have `type="button"` and no `disabled`; the hint line follows the switch value; `OfferNotice` has `role="status"` and one button for each Choice; a click handler on each button emits `shelf`, `dark` or `choose` with the right value (call the handlers with a hand-made event). **Validates: Requirements 2.1, 2.3, 3.1, 3.7, 4.3, 4.5, 15.3**
    - _Requirements: 2.1, 2.3, 3.1, 3.7, 4.3, 4.5, 15.3, 16.3_

  - [x] 9.2 Write the components
    - `apps/stories/src/ui/dock.ts`, `offer.ts`, `notice.ts` as the design says: `defineComponent` with a render function, props, emits, no template. Text comes from `text.ts` through a `text` prop
    - _Requirements: 2.1, 2.3, 3.1, 3.7, 4.3, 4.5, 7.2, 10.6, 10.7, 12.4, 15.3_

- [x] 10. Checkpoint - Ensure all tests pass
  - Run `pnpm test`. If any test fails, fix the code, not the test. Do not go on until it passes
  - _Requirements: 18.1_

- [x] 11. The build plugin, the page and the icons
  - [x] 11.1 Write the tests
    - File: `apps/stories/test/plugin.unit.test.ts`: `renderStoriesModule([])` is `export default [];`; `renderStoriesModule(stories)` parses back to the stories, each with a `words` field equal to `countWords(text)`; `storiesConfig({ env: {} }).plugins` holds a plugin whose `name` equals that of `storyLibraryRelease()`, and the same with `TICKERTAPE_RELEASE: "1"`; `apps/stories/src/clock.ts`: with fake timers `timerClock.sleep(100)` is pending at 99 ms and resolved at 100 ms; `storiesConfig({ env: {} })` has `base` equal to `appBase("stories")`; its `define` holds `__TICKERTAPE_VERSION__` and `__TICKERTAPE_RELEASE__`; with `TICKERTAPE_RELEASE: "1"` the release flag is true. **Validates: Requirements 1.3, 1.5**
    - File: `apps/stories/test/icons.unit.test.ts`: `public/icons/icon-192.png` and `icon-512.png` decode to 192 by 192 and 512 by 512. **Validates: Requirement 14.4**
    - _Requirements: 1.3, 1.5, 14.4_

  - [x] 11.2 Write the plugin, the config and the page
    - `apps/stories/vite/stories-module.ts` (`renderStoriesModule`, adding `words` with `countWords`), `apps/stories/src/clock.ts` (`timerClock`), the `storyLibraryRelease({ release: isReleaseBuild(env) })` plugin in `storiesConfig` (Requirements 1.8, 1.9), `emitWorker({ app, base, version, files })` with `files` made by `withBase(base, path)`, the manifest and home links made by `withBase(appBase("stories"), "manifest.webmanifest")` and `siteLink()` (both calls take two arguments, or none for `siteLink`), and `apps/stories/vite/plugin.ts` (`storiesPlugin`: `virtual:stories`, `transformIndexHtml` with `stampPage`, `writeBundle` with `emitWorker` and `manifestFor`) and `apps/stories/vite.config.ts` (`storiesConfig` and the default export), as the design says. `apps/stories/src/virtual-stories.d.ts` declares the module. Finish `index.html`: the manifest link and the home link, both with addresses made by `withBase` and `siteLink` at build time through `transformIndexHtml` (the tokens are replaced by the plugin, so `index.html` itself holds no address)
    - If Vite cannot load `vite.config.ts` because a workspace package exports TypeScript, change the `build`, `dev` and `preview` scripts to add `--configLoader runner`, and say so in the commit message. Change nothing else
    - _Requirements: 1.2 to 1.6, 13.1 to 13.3, 14.2, 14.3, 14.6_

  - [x] 11.3 Make the icons
    - `apps/stories/scripts/make-icons.ts` as the design says. Run it with `node --import ./kit/core/scripts/register.mjs apps/stories/scripts/make-icons.ts`. Commit the two PNGs. Open both and check by eye that the ghost shape reads at both sizes
    - _Requirements: 14.3, 14.4_

- [x] 12. The browser tests, the wiring tests and the root component
  - [x] 12.1 Write the browser tests first
    - File: `apps/stories/test/helpers/browser.ts`: `startPreview(outDir)` (Vite `preview` on `127.0.0.1`, port 0, returns the address and a `close`), `launchChromium()` (catches a missing browser and throws the message `Chromium is not installed. Run: pnpm exec playwright install chromium-headless-shell`), `newGuardedContext(browser, options)` (aborts and records any request whose host is not `127.0.0.1`), `blackPixels(page)` (reads the canvases of `[data-testid=receipt]` with `getImageData`) and `storyTitle(page)` (from the text copy)
    - File: `apps/stories/test/browser/dispenser.browser.test.ts`: the ten tests of the table in the design's Browser tests section, each named after the requirements it checks, in this order: Print one story, The Offer, Skip the feed, Reduced motion, Reading first, Laptop, No repeats, Reload, Offline, Version and way home. An `afterEach` fails the test when the guarded context recorded a blocked request. Each test uses a fresh context. The setup builds once and has a 180 second timeout, each test 60 seconds
    - The `Skip the feed` test uses `page.clock.install()`. The app's `timerClock` waits with `setTimeout` (Requirement 9), so the feed stands still under it
    - Add the `Keys` test of the design and the checks of Requirement 7.8 to `Reading first`: the Machine and the Paper_Area have `overflow-y` of `visible`, and the page, not a box, scrolls
    - The text copy is `[data-testid=receipt] [role=region]` and the canvases are in `[data-testid=receipt] [aria-hidden=true]`, as Requirement 15.4 says; the tests use no class name
    - These tests are written before the app and only pass once task 12.3 and task 14 are done. Do not `git add` this file until task 14.1 passes it. The `Keys` test relies on the orchestrator's kit change for `stories:device`, which task 1.2 checks is in place
    - **Validates: Requirements 2.2, 3.5, 4.1 to 4.5, 5.3, 5.4, 5.8, 7.2, 7.3, 8.2, 8.3, 9.2, 9.3, 10.1 to 10.3, 13.1, 13.3, 14.5, 17.1 to 17.5**
    - _Requirements: 17.1 to 17.5_

  - [x] 12.2 Write the wiring, scan and build tests
    - File: `apps/stories/test/app.wiring.unit.test.ts`: with `@vue/server-renderer`, render the root component with fake dependencies (a fake `storage`, a fixed `random`, a fixed stories list, a fake `usePrinting`-style environment as the design's `createApp` options allow) and find: the Dock with three buttons; the `ScreenPrinter` Control; the `PaperPicker` inside `details`; no `PrintButton`; `BrowserNote` when printing is not supported; the empty-Machine line before the first tap. Read `src/main.ts` and `src/app.ts` as text and find `browserReducedMotion` passed as `reducedMotion`, `finishFeed` called for `skip`, `tearOff` called, `settleTop` called and `registerWorker("stories"` only under a production check. **Validates: Requirements 7.5, 7.7, 9.2, 9.3, 12.1, 12.2, 12.3, 14.1**
    - File: `apps/stories/test/source-scan.unit.test.ts`: the files under `apps/stories/src/`, `vite/` and `scripts/` (the test lists what it scanned and fails when the list is empty) do not contain `/tickertape/`, `fetch(`, `XMLHttpRequest`, `WebSocket` or `EventSource`; `Math.random` appears only in `src/main.ts`; `countWords` and `loadStories` appear nowhere under `src/`, and every import from `@tickertape/story-library` there is an `import type`; `localStorage` appears only in `src/main.ts` and, as a type name, in `src/settings.ts`; `clearOwnData` and `localStorage.clear` appear nowhere. **Property 24 (source part): Nothing is fetched. Validates: Requirements 1.3, 1.6, 1.7, 5.6, 11.6**
    - File: `apps/stories/test/build.property.test.ts`: build a Local_Build into a temporary folder with `build(storiesConfig({ env: {}, outDir }))` (helper `test/helpers/build.ts`, which also removes the folder afterwards). Find `index.html` with no `%BUILD_VERSION%` and one `data-build-version` element whose text is of the form `Build <word>, <d> <month> <year>`; `sw.js`, `manifest.webmanifest` and `icons/icon-192.png`; the manifest's `id`, `start_url` and `scope` equal `appBase("stories")`, with a 192 and a 512 icon under it; `sw.js` mentions only cache names that start with `stories-`; the link `Back to Tickertape` has the `href` of `siteLink()`; no `src`, `href` or `url(` points to another site (**Property 24, built part**); every story of `loadStories({ release: false })` is in the bundle. A build with `TICKERTAPE_COMMIT` set to `nothex` throws with a message that names the variable (**Validates: Requirement 13.2**). Then build a Release_Build (`env: { TICKERTAPE_RELEASE: "1" }`) into another folder and find no file whose text holds `needleOf(text)` (helper `test/helpers/needle.ts`: the first run of at least 30 characters of ASCII letters and single spaces) of any story whose `status` is `awaiting-review` in `loadStories({ release: false })`. The test fails with a message when no story is awaiting review or a story has no such run. The Local_Build check uses the same helper and finds the needle of every story of `loadStories({ release: false })`. **Property 23: A release holds no unreviewed text. Validates: Requirements 1.5, 1.6, 13.1, 13.2, 13.3, 14.2, 14.3, 14.6, 17.6**
    - _Requirements: 1.3, 1.5, 1.6, 1.7, 5.6, 7.5, 7.7, 9.2, 9.3, 11.6, 12.1 to 12.3, 13.1 to 13.3, 14.1 to 14.3, 14.6, 17.6_

  - [x] 12.3 Write `app.ts` and `main.ts`
    - `apps/stories/src/app.ts`: `createStoriesApp(options)` with `options` for `stories`, `storage`, `random`, `registerWorker`, `reducedMotion` and the printing environment, so a test can pass fakes. It composes the page of the design: the Machine, the Paper_Area, the notices, the Controls, `details` with `PaperPicker`, and the Dock; and wires `chooseStory`, `buildReceipt`, `nextAfterTap`, `afterJob`, `usePrinting`, `tearOff`, `finishFeed` and `settleTop` as the design lists. Follow the feed with `window.scrollTo({ top: document.documentElement.scrollHeight })` and settle with `window.scrollTo` after `settleTop`, both through options a test can fake. Wrap `ScreenPrinter` in `div[data-testid="receipt"]`. Pass `clock` (the `timerClock` of `src/clock.ts` in `main.ts`, a fake in tests) and `surface` to `usePrinting` Never scroll after the settle
    - `apps/stories/src/main.ts`: import `virtual:stories` and `style.css`, make the real options (`browserStorage()`, `Math.random`, `browserReducedMotion`, `browserEnv()`, `registerWorker`), mount to `#app`, and call `registerWorker("stories", navigator)` only when `import.meta.env.PROD` is true. This is the only file that calls `Math.random`
    - Run `pnpm --filter ./apps/stories build` and `pnpm --filter ./apps/stories preview` once by hand, and open the page in the headless browser of task 14 if it is installed, to see that it loads
    - _Requirements: 2 to 5, 7 to 9, 11, 12, 14, 15_

- [x] 13. Checkpoint - Ensure all tests pass
  - Run `pnpm vitest run --exclude "apps/stories/test/browser/**"`. The browser file from task 12.1 is left out here and runs in task 14. If any test fails, fix the code, not the test
  - _Requirements: 18.1_

- [x] 14. Run the browser tests
  - [x] 14.1 Run them and fix the app, not the test
    - Run `pnpm vitest run apps/stories/test/browser`. If the browser is missing, the failure must print the install command. Install it, run again, and make every test pass by fixing the app. Run `pnpm test` as well
    - If a browser test shows a defect in the app (the Dock covers the last row, the Machine is not centred, the switch is not saved), fix `app.ts`, `style.css` or a component, and add a unit test for the defect where one can catch it without a browser
    - _Requirements: 17.1 to 17.5_

- [x] 15. Write the stage record
  - [x] 15.1 Add the record
    - File: `records/<date>-story-dispenser.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what the property tests caught, what surprised us, anything cut and why, how many stories each shelf held in the Local_Build and in the Release_Build on the day, which shelves had a ghost story and how many dark tales, and the real length of the longest story's feed if the browser test measured it. State only what was measured, and label anything else as an estimate. Name the open points of the design that are still open (the key names, the first paragraph split)
    - _Requirement: 18.6. `.kiro/steering/roadmap.md` asks for one short record at the end of every stage_

- [x] 16. Final checkpoint - Ensure all tests pass
  - Check that these exist: `apps/stories/src/choose.ts`, `settings.ts`, `tap.ts`, `settle.ts`, `theme.ts`, `text.ts`, `app.ts`, `main.ts`, `style.css`, `receipt/index.ts`, `receipt/parts.ts`, `apps/stories/vite/plugin.ts`, `apps/stories/vite.config.ts`, `apps/stories/public/icons/icon-192.png`, `icon-512.png`, `apps/stories/test/browser/dispenser.browser.test.ts` and the record
  - Run `pnpm test`, then `pnpm --filter ./apps/stories build`, and check that `apps/stories/dist/` holds `index.html`, `sw.js` and `manifest.webmanifest`, and that `git status --short` does not list `apps/stories/dist/`
  - If any test fails, a command fails, or a file is missing, stop and say why, naming it. Do not ask the user for input. Do not run the publish workflow

## Notes

- Every test task is required, including every property test and every browser test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task names the requirements it covers, for traceability
- `UPDATE_GOLDEN=1` is for task 7.3 only. Never set it to make a failing golden pass
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- This spec changes no file in `kit/`, `story-library/` or `site/`. It adds `apps/stories/`, one record, a lockfile change, one step in `.github/workflows/ci.yml`, and a `NOTICE` line if `NOTICE` lists dependencies
- Never run the publish workflow, `gh workflow run`, or anything that deploys

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "2.1", "3.1", "4.1", "5.1", "6.1", "7.1", "8.1", "9.1"] },
    { "id": 3, "tasks": ["1.4", "2.2", "4.2", "6.2", "8.2"] },
    { "id": 4, "tasks": ["3.2", "7.2"] },
    { "id": 5, "tasks": ["5.2", "7.3", "9.2"] },
    { "id": 6, "tasks": ["10"] },
    { "id": 7, "tasks": ["11.1", "11.2", "11.3"] },
    { "id": 8, "tasks": ["12.1", "12.2", "12.3"] },
    { "id": 9, "tasks": ["13"] },
    { "id": 10, "tasks": ["14.1"] },
    { "id": 11, "tasks": ["15.1"] },
    { "id": 12, "tasks": ["16"] }
  ]
}
```

## Amendment: dark tales

The Ghost_Switch of the first version of this spec is the Dark_Switch, as `.kiro/specs/dark-tales/` Requirement 10 says. Any name above that still says `ghost` for the switch, the saved value, the Offer or a handler means the Dark tales version: `darkTales`, `no-dark`, `dark`. The dispenser reads `mark` from the library and never decides it.
