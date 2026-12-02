# Implementation Plan: Morning Paper

## Overview

All app code goes in `apps/brief/` (TypeScript and Vue 3 render functions). The receipt code is in `apps/brief/src/receipt/`, the page in `apps/brief/src/ui/`, tests in `apps/brief/test/`. No file in `kit/` changes, and no part is added to the kit. The only files outside `apps/brief/` that change are the root `pnpm-lock.yaml`, `NOTICE`, `.github/workflows/ci.yml` (one step, task 1.2), `docs/research/morning-paper-feeds.md` (task 15) and `records/` (task 30).

Order of work: the six slices from the roadmap, in order. Each slice ends in a checkpoint where `pnpm test` passes, `pnpm --filter @tickertape/app-brief build` works, the Browser_Test passes, and the app opens, previews and prints with the slices built so far.

1. Slice 1 (tasks 1 to 10): masthead, date, place, sun times, to-dos, the story stub and the note, the budget and the Fits, and Print working. It also holds the shared base: the package, dates, cities, settings, the builder, the page and the Browser_Test.
2. Slice 2 (tasks 11 to 14): weather, with Last_Good_Data.
3. Slice 3 (tasks 15 to 18): news and "On this day", after the feed check.
4. Slice 4 (tasks 19 to 22): the sudoku and yesterday's answer.
5. Slice 5 (tasks 23 to 25): the story.
6. Slice 6 (tasks 26 to 28): the Daily Haunt switch.
7. Tasks 29 to 31: a sweep of the screen text, the record, and the final checkpoint.

Read these before the first task, all of them, start to finish: `.kiro/steering/roadmap.md` (the Stage 8 answers), `.kiro/steering/receipt-design.md`, `.kiro/steering/writing-style.md`, `.kiro/steering/structure.md`, `.kiro/steering/tech.md`, and in `.kiro/specs/`: `component-library/design.md`, `browser-printing/design.md` and `deploy-workflow/design.md` when present. If a name in `design.md` of this spec does not exist in the code, stop and say which, as Requirement 1.6 says.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: morning-paper, Property N: ...` tag on each. Every property test is named `Property N: <title>`, with N and the title exactly as in `design.md`, even where a task writes `Property 17, on the paper` or `first half` to say which part it checks. Where one property is checked in more than one file, each test carries the same name. Keep generated documents small enough that 100 runs finish in a few seconds. No test may use the network. The Browser_Test uses `playwright` with Chromium and `vite preview` on `127.0.0.1`.

A commit needs a passing `pnpm test` (`.kiro/steering/unattended.md`). So write a task's tests first, make them fail for the right reason, then write the code, and commit the test sub-task and the code sub-task together. Tick both in the same commit, and name both in the message.

Every test task is required. Within each task the test sub-tasks come first and sit in the same wave as, or an earlier wave than, the code they check. Nothing is marked optional.

Run `pnpm test` from the repo root for every checkpoint. The Browser_Test is part of it. If Chromium is missing, the test fails with the message `Chromium for Playwright is not installed. Run: pnpm exec playwright install chromium, then run pnpm test again.` Do what it says, and run again.

## Tasks

### Slice 1: masthead, date, place, sun, to-dos, stub, Print

- [x] 1. Check the ground and set up the package
  - [x] 1.1 Write the package tests
    - File: `apps/brief/test/package.unit.test.ts`: `apps/brief/package.json` has the name `@tickertape/app-brief`, `@tickertape/core` and `@tickertape/web` as `workspace:*` dependencies, `vue` as a dependency, and `playwright`, `vite`, `fast-check`, `@vue/server-renderer` under `devDependencies`; `NOTICE` mentions `playwright`
    - File: `apps/brief/test/source-scan.unit.test.ts`: no file in `apps/brief/src/receipt/` contains `from "vue"`, `window.`, `navigator`, `localStorage`, `fetch(`, `document.createElement`, `document.querySelector`, `document.getElementById`, `document.body`, `Date.now`, `new Date(` (except in `date.ts`, which may use `Date.UTC` only), `Math.random` or `performance.now`; `@tickertape/story-library` is imported only in `apps/brief/src/stories.ts`; `@tickertape/deploy` is imported only in `apps/brief/src/site.ts` (`stories.ts` imports nothing from it); no file under `apps/brief/` imports a kit file by path (`kit/` or `../kit`); the test lists the files it scanned and fails if the list is empty. `fetch(`, `XMLHttpRequest` and `WebSocket` appear nowhere in `apps/brief/test/` except in the two scan files `source-scan.unit.test.ts` and `network-scan.unit.test.ts`, which name them to search for them, and only in `apps/brief/src/ui/usePaper.ts` under `src/`
    - _Requirements: 1.1 to 1.9, 22.1_

  - [x] 1.2 Set up the package
    - Check the ground, and write the answers in the first commit message body: do `kit/web/src/index.ts`, `kit/web/src/vue/index.ts` and `kit/core/src/components/index.ts` export what `design.md` names (`runJob`, `createScreenPrinter`, `usePrinting`, `ScreenPrinter`, `componentParts`, `contextFor`)? Does `kit/deploy/` exist? Does `story-library/src/index.ts` export `loadStories`? If `kit/web` or the components are missing, stop and say so, because the paper cannot be built without them. Prefer the real packages: `kit/deploy` and the story library should be merged to the branch before this app is built, so merge `master` again first if they are not there. If one is still missing, use the stand-ins of Requirements 23.5 and 14.3 and carry on
    - In `apps/brief/package.json` set `dependencies` (`@tickertape/core`, `@tickertape/web` as `workspace:*`, `@tickertape/deploy` and `@tickertape/story-library` as `workspace:*` when the packages exist, `vue` `^3.5.0`), `devDependencies` (`vite`, `playwright`, `fast-check`, `@vue/server-renderer`, `typescript`, `vitest`, at the versions `kit/web/package.json` uses where it has them), and the scripts `dev` (`vite`), `build` (`vite build`), `preview` (`vite preview`) and `typecheck`
    - Run `pnpm install` and commit `pnpm-lock.yaml`. Then run `pnpm exec playwright install chromium`. If the install of the browser fails, stop and say so in the report. Do not carry on
    - Write `apps/brief/index.html`, `apps/brief/vite.config.ts` (using `viteSettings("paper", version)` when `@tickertape/deploy` exists, else a stand-in that sets base `/tickertape/paper/` and defines `__TICKERTAPE_RELEASE__` as `process.env.TICKERTAPE_RELEASE === "1"`), `apps/brief/src/main.ts` (a placeholder that mounts a heading), `apps/brief/src/site.ts`, `apps/brief/src/stories.ts` and `apps/brief/src/kit.ts` as `design.md` describes. Remove `apps/brief/src/.gitkeep`
    - Add `pnpm exec playwright install --with-deps chromium` to `.github/workflows/ci.yml` after `pnpm install --frozen-lockfile` and before `pnpm test`. Do not touch any other workflow
    - Add `playwright` (Apache 2.0) to `NOTICE`. Add the two data sources in tasks 13 and 17
    - Run `pnpm test`, then `pnpm --filter @tickertape/app-brief build`
    - _Requirements: 1.1 to 1.9, 21.2, 23.1, 23.5_

- [x] 2. Dates, cities and saved settings
  - [x] 2.1 Write the date tests
    - File: `apps/brief/test/receipt/date.property.test.ts`: for random dates from 2000-01-01 to 2100-12-31, `addDays` round trips, `dayNumber` rises by 1 per day, `dateInWords` has the weekday that `Date.UTC(...)` gives, `parseDateKey` accepts real dates and refuses `2026-02-30`, `2026-13-01` and text that is not a date; `dateInZone` for random instants and zones equals the `Intl` date. **Property 4: Dates are right for every day. Validates: Requirements 4.1, 4.2, 4.3**
    - File: `apps/brief/test/receipt/date.unit.test.ts`: `dateInWords("2026-12-01")` is `Tuesday 1 December 2026`; 29 February 2028 exists and 2100-02-29 does not; `dateInZone` of 2026-12-01 23:30 UTC is `2026-12-02` in `Pacific/Auckland` and `2026-12-01` in `Europe/London`
    - _Requirements: 4.1 to 4.3_

  - [x] 2.2 Write the date code
    - Files: `apps/brief/src/receipt/types.ts` and `date.ts`
    - _Requirements: 4.1 to 4.3_

  - [x] 2.3 Write the city tests
    - File: `apps/brief/test/receipt/cities.property.test.ts`: the City_List rules and `nearestCity` against a brute-force haversine for random points. **Property 5: The city list obeys its rules. Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.6**
    - _Requirements: 3.1 to 3.4, 3.6_

  - [x] 2.4 Write the city code
    - File: `apps/brief/src/receipt/cities.ts` (about 100 cities, London first, with `lat`, `lon` and an IANA `timeZone`, every name printable in `bodyFont.characters`)
    - Check the city list against Requirement 3.3 by running the test, and add cities until it passes. Do not weaken the rule
    - _Requirements: 3.1 to 3.4, 3.6_

  - [x] 2.5 Write the settings tests
    - File: `apps/brief/test/receipt/store.property.test.ts`: round trip, bad stored values, throwing `setItem`, keys start with `paper.`, examples when `todos` was never saved, the haunt default by release flag. **Property 22: Saved settings come back, and bad ones never break the app. Validates: Requirements 3.9, 6.2, 6.11, 6.12, 9.1, 15.1, 17.1, 18.5, 23.3**
    - _Requirements: 3.9, 6.2, 6.11, 6.12, 9.1, 15.1, 17.1, 18.5, 23.3_

  - [x] 2.6 Write the settings code
    - Files: `apps/brief/src/receipt/store.ts`, and a first `words.ts` with the example to-dos `Phone the dentist` and `Buy milk`
    - _Requirements: 3.9, 6.2, 6.11, 6.12, 9.1, 15.1, 17.1, 18.5, 23.3_

- [x] 3. Sun times
  - [x] 3.1 Write the tests
    - File: `apps/brief/test/receipt/almanac.ts` (a data file, not a test): published sunrise and sunset times, in local time, for London, Reykjavik, Singapore, Sydney, Auckland and Tromsø on four dates each (21 March, 21 June, 23 September, 21 December of 2026). Name the source in a comment for each place (for example timeanddate.com). Take the values from the source and not from `sun.ts`. If a value cannot be found, leave that place out of the table and say so in the task report
    - File: `apps/brief/test/receipt/sun.property.test.ts`: the almanac table within 3 minutes; for random dates and listed cities, `sunsetMs > sunriseMs` for `day`, printed daylight equals the difference of the printed times, `HH:MM` equals `Intl`'s own text for the instant, polar kinds print no time and the sentence in words; Tromsø on 2026-06-21 is `polar-day`, on 2026-12-21 `polar-night`. **Property 6: Sun times are worked out right and printed in local time. Validates: Requirements 5.1 to 5.6**
    - File: `apps/brief/test/receipt/sun.unit.test.ts`: `formatDuration(468)` is `7 h 48 min`, `formatDuration(60)` is `1 h 0 min`; `skyLines` for London on 2026-12-21 has `Sunrise`, `Sunset`, `Daylight` and the label line, in that order
    - _Requirements: 5.1 to 5.7_

  - [x] 3.2 Write the code
    - File: `apps/brief/src/receipt/sun.ts` with `sunTimes`, `formatLocalTime`, `formatDuration` and `skyLines` (no `darkHours` yet; task 26.2 adds it), as `design.md` gives, with the `shortcut` comment. Add the fixed words for the polar days to `words.ts`
    - _Requirements: 5.1 to 5.7_

- [x] 4. Kit probe and to-do stubs
  - [x] 4.1 Write the tests
    - File: `apps/brief/test/fakes/fake-kit.ts`: `fakeKit(overrides)` wraps the real kit so a test can make `expand` throw, and `CAPS_NONE`, `CAPS_ALL`
    - File: `apps/brief/test/receipt/capabilities.property.test.ts`: `detectCapabilities(realKit, PROFILE_58MM)` is true for a capability if and only if the kit accepts the probe (the test makes the same probe by hand: a `bigStub` with a 60-character title, and a tear cut between two stubs checked on the laid-out page, which must not be a full cut); `partialCut` is false for a profile whose `printer.partialCut` is false even when the kit supports it, and true only for a profile with it true; a kit whose `expand` throws gives all false and does not throw. **Property 9: The app works with the kit it has. Validates: Requirements 7.1, 7.2, 7.3, 7.8**
    - File: `apps/brief/test/receipt/todos.property.test.ts`: random lists of 1 to 8 to-dos, at 384, 512 and 576, with `CAPS_NONE` and, when the real kit supports them, `CAPS_ALL`: every word present, reverse order, one stub each, `n` Tear_Lines (one above every stub), none after the last; no `cut` of style `full` or without a style anywhere; no `cut` at all with `CAPS_NONE`; `partial` only with `caps.partialCut` and the setting; `normaliseTodos` trims, drops empty text and text over 60 characters, and keeps at most 8. **Property 7: To-dos print first at the bottom, one stub each. Validates: Requirements 6.1, 6.3, 6.4, 6.5, 7.4, 7.7. Property 8: A full cut is never made between stubs. Validates: Requirements 6.6 to 6.9, 7.6**
    - File: `apps/brief/test/receipt/todos.unit.test.ts`: a to-do of 60 characters and a word of 40 letters break without loss; two to-dos with `CAPS_NONE` give a line of `- ` characters as wide as the columns between them; the Fallback_Stub lines are bold runs
    - _Requirements: 6.1, 6.3 to 6.9, 7.1 to 7.8_

  - [x] 4.2 Write the code
    - Files: `apps/brief/src/receipt/capabilities.ts` and `todos.ts` as `design.md` gives. Use `PROFILE_58MM.printer` for the probes
    - Check that the fallback document goes through the real kit's `expand` and `layout` at all three widths
    - _Requirements: 6.1, 6.3 to 6.9, 7.1 to 7.8_

- [x] 5. Budget replay and Fits
  - [x] 5.1 Write the tests
    - File: `apps/brief/test/receipt/budget.property.test.ts`: documents of groups with the priorities of `PRIORITY` and plain text lines inside, laid out by the real `layout` with random budgets; `decisionsFrom` keeps only Cut_Order Decisions in the kit's order and stops at the first other one; `applyDecisions` removes exactly the removed Sections, uses the variant where a `variant` Decision says, and never changes its input; the result of the budget replay fits the budget when the four cuts are enough. **Property 18: The budget cuts in Tony's order and keeps what must stay (first half: the Sections removed are a prefix of the Cut_Order). Validates: Requirements 15.2 to 15.4, 15.7, 15.8**
    - File: `apps/brief/test/receipt/fits.unit.test.ts`: a Fit for each state and reason in `design.md`'s table; Fits are in paper order; a Section of a slice not yet built is not listed
    - _Requirements: 15.2 to 15.8, 16.1 to 16.3, 24.4_

  - [x] 5.2 Write the code
    - Files: `apps/brief/src/receipt/budget.ts` and `fits.ts` as `design.md` gives, and `SECTION_ORDER`, `PRIORITY`, `CUT_ORDER` and `SECTIONS_BUILT` in `sections.ts` (the section functions come in task 6.2). `SECTIONS_BUILT` is `["masthead", "sky", "storyStub", "note", "todos"]` now, and each later slice adds its ids
    - _Requirements: 15.2 to 15.8, 16.1 to 16.3, 24.4_

- [x] 6. The builder
  - [x] 6.1 Write the tests
    - File: `apps/brief/test/receipt/build.property.test.ts`: random inputs (date, place from the list, to-dos, note, budget, storiesAddress or null, the three widths): the same input gives equal results; Sections are in paper order, `masthead` first and `todos` last; the reading text holds the Place's name and the date in words; a `qrCode` Part exists if and only if the address is set; all items inside the content width; the masthead is not taller at 576 than at 384; every `ok: true`. **Property 1: The same input gives the same paper. Validates: Requirements 2.6, 15.8, 1.3. Property 2: The Sections come in Tony's order. Validates: Requirements 2.2, 2.3, 2.4, 6.3. Property 3: Every paper names its place and date. Validates: Requirements 3.8, 4.4, 3.6. Property 10: The QR code appears only when the address is set. Validates: Requirements 8.2, 8.3, 8.5. Property 24: The paper works at every width. Validates: Requirements 2.7, 2.8, 6.4**
    - File: `apps/brief/test/receipt/build.unit.test.ts`: London on 2026-12-01 with the two example to-dos gives a paper whose reading text starts with `The Morning Paper`; a bad profile gives `{ ok: false }` with a `field` and no throw; with a budget of 1 cm nothing but the Protected_Sections is left and `overBudget` is a positive number; with `PROFILE_58MM` and `PROFILE_80MM` both build
    - File: `apps/brief/test/receipt/budget-build.property.test.ts`: random inputs and random budgets from 1 to 120 cm, through `buildPaper` with the Sections built so far (later slices extend it): the Protected_Sections that have data are always present; nothing is removed when `lengthCm` of the unreduced paper is within the budget; the text of every removed Section is absent from the page's reading text; `overBudget` is `null` within the budget, and otherwise a number equal to `lengthCm - budgetCm` to one decimal place; the Decisions are equal for equal input. **Property 18: The budget cuts in Tony's order and keeps what must stay (second half). Validates: Requirements 15.2 to 15.8, 4.5, 5.8, 8.5, 9.4**
    - File: `apps/brief/test/receipt/fits.property.test.ts`: for random inputs, a Section's Fit is `left-out` if and only if its text is not in the page's reading text. **Property 19: The Fits tell the truth. Validates: Requirements 16.1 to 16.4**
    - _Requirements: 1.3, 2.1 to 2.9, 3.6, 3.8, 4.4, 4.5, 5.8, 8.1 to 8.5, 9.1 to 9.4, 15.1 to 15.8, 16.1 to 16.4, 24.4_

  - [x] 6.2 Write the code
    - Files: `apps/brief/src/receipt/sections.ts` (the section functions for `masthead`, `sky`, `storyStub`, `note` and `todos`) and `build.ts` with `buildPaper(input, profile, kit, caps)` as `design.md` gives. Put every fixed string in `words.ts`
    - Use `kit.componentParts(skin)` with the skin passed as data. Never test a skin's id
    - Check the output with the real kit at the three widths
    - _Requirements: 1.3, 2.1 to 2.9, 3.6, 3.8, 4.4, 4.5, 5.8, 8.1 to 8.5, 9.1 to 9.4, 15.1 to 15.8, 16.1 to 16.4, 24.4_

- [x] 7. The Browser_Test
  - [x] 7.1 Write the harness and the test
    - File: `apps/brief/test/e2e/harness.ts` with `startApp()` and `launchChromium()` as `design.md` gives. `launchChromium` turns a missing browser into the exact message of Requirement 21.3
    - File: `apps/brief/test/e2e/harness.unit.test.ts`: with a fake launcher that throws `Executable doesn't exist at /x`, the error message is exactly the Requirement 21.3 text; any other error is passed on unchanged
    - File: `apps/brief/test/e2e/print.e2e.test.ts`: for the laptop viewport (1280 by 800) and the phone viewport (390 by 844), with reduced motion on, the context created with `serviceWorkers: "block"` (a service worker would answer requests that `route` never sees), and every host but `127.0.0.1` blocked: open the page; assert `data-slip` of `screen-paper` is not `done`; count the requests to `api.open-meteo.com` and `api.wikimedia.org` with a `page.on("request")` counter (in this slice both counts are 0 before and after, because no feed code exists; tasks 13.1 and 17.1 require exactly one more after the click); the button named `Print paper` is inside the viewport; click it once; wait for `[data-testid="screen-paper"][data-slip="done"]`; at least one `canvas` inside `[data-testid="screen-paper"]` has a black dot (read with `getImageData`); the paper's text copy holds `The Morning Paper` or `The Daily Haunt`; on the phone, scroll to the end of the page and the button is still inside the viewport; after Print every `localStorage` key and every name from `caches.keys()` starts with `paper` (Requirement 23.3, including the kit's device key `paper:device`). Timeouts: 60,000 ms for each test and 120,000 ms for the build. Close the browser and the server in `afterAll`, whatever happens
    - The Browser_Test cannot pass until task 8.7 is done. Do not commit it alone: a commit needs a passing `pnpm test`. Commit tasks 7.1 and 8.1 to 8.7 together, and name them in the commit message
    - _Requirements: 21.1 to 21.8, 21.10, 18.7, 18.8, 23.3_

- [x] 8. The page
  - [x] 8.1 Write the view tests
    - File: `apps/brief/test/ui/views.unit.test.ts`: render `Desk`, `Form`, `FitsPanel` and `Machine` with `@vue/server-renderer` for a first visit, a saved list, each Fit state, each job state and haunt on and off (the switch is built in task 27; here it is off): the HTML has no `null`, `undefined`, `NaN` or empty button; has `data-testid` `print-button`, `print-bar` and `screen-paper`; has the one sentence of Requirement 18.6 and the two example to-dos on a first visit; names the place; has the labels "Print paper", "Use my location", "Add a to-do", "Remove", "Cut between stubs" (only when `caps.partialCut` and the profile allow it), "Paper length"; shows `data-build-version`
    - File: `apps/brief/test/ui/use-paper.unit.test.ts`: with a fake Fetcher, fake storage and a fixed clock: changing a to-do saves it and rebuilds the paper within the debounce; a thirteenth keystroke does not rebuild twice; the ninth to-do is refused with the message; "Use my location" with a fake position sets `Near <city>` and saves it; a refused position keeps the place and gives numbered steps; the preview never calls the USB transport
    - File: `apps/brief/test/ui/text.property.test.ts`: every string in `ui/text.ts` and `receipt/words.ts` follows the style rules. **Property 23, strings: Every fixed string follows the style rules. Validates: Requirements 20.1 to 20.5**
    - _Requirements: 3.5 to 3.7, 6.1, 6.2, 6.7, 6.8, 15.1, 16.5, 16.6, 18.1 to 18.11, 19.1 to 19.6, 20.1 to 20.5_

  - [x] 8.2 Write the screen text
    - File: `apps/brief/src/ui/text.ts`: every screen string as data (the labels and sentences the view tests of 8.1 name)
    - _Requirements: 18.6, 20.1 to 20.5_

  - [x] 8.3 Write the page state
    - Before writing, read the real signatures in `kit/web/src/index.ts`, `kit/web/src/dom/index.ts` and `kit/web/src/vue/index.ts`. Use only names that exist. If one in `design.md` is missing, stop and say so
    - File: `apps/brief/src/ui/usePaper.ts`: the form state, saved settings, the preview with `runJob` (no feed, never USB), `print()` with `usePrinting` and `browserReducedMotion`, the debounce, the ninth-to-do refusal, "Use my location" with its numbered steps, and the fetches on open, on each Place change and on Print
    - _Requirements: 3.6, 3.7, 6.1, 6.2, 10.7, 15.1, 18.3, 18.4, 19.1 to 19.3_

  - [x] 8.4 Write the Machine
    - Read the Story dispenser's page in `apps/stories/src/` if it exists, and copy its numbers and class names (Decision 8)
    - Files: `apps/brief/src/ui/Machine.ts` and `machine.css`: the slot, the paper, the kit's `ScreenPrinter`, `PrintButton`, `PrinterStatus`, `ErrorNotice`, `PrinterConnect` and `PaperPicker`, the tap to finish the feed, tearing off, and the `data-testid` and `data-slip` attributes of `design.md`
    - _Requirements: 18.2, 18.7, 18.8, 19.2 to 19.6_

  - [x] 8.5 Write the form
    - File: `apps/brief/src/ui/Form.ts`: the Place choice and "Use my location", the to-do rows with "Add a to-do" and "Remove", the note, "Cut between stubs" (only when `caps.partialCut`), "Paper length", and the first-visit examples and sentence
    - _Requirements: 3.5, 3.6, 6.1, 6.2, 6.7, 6.8, 15.1, 18.5, 18.6_

  - [x] 8.6 Write the Fits panel
    - File: `apps/brief/src/ui/FitsPanel.ts`: one Fit per Section as words, the paper length against the budget, readable by a screen reader, updated when the paper changes
    - _Requirements: 16.5, 16.6, 18.11_

  - [x] 8.7 Write the Desk and mount it
    - Files: `apps/brief/src/ui/App.ts` and `apps/brief/src/main.ts`: the Desk layout (two columns above 900 px, the Machine under the form below it), the fixed Print bar on a phone, the build version, the site link and the keyboard labels
    - Run `pnpm test`. The Browser_Test of task 7.1 must pass now
    - _Requirements: 3.8, 18.1, 18.7 to 18.10, 21.4, 21.5_

- [x] 9. Offline, install and the build version
  - [x] 9.1 Write the tests
    - File: `apps/brief/test/build-output.unit.test.ts`: build the app to a temporary folder with Vite (the same helper as the harness) and check: `index.html` holds `data-build-version` with the version text and no `%BUILD_VERSION%`; `sw.js` and `manifest.webmanifest` exist (when `@tickertape/deploy` exists), the manifest's `scope`, `start_url` and `id` are `/tickertape/paper/`; no built file mentions `/tickertape/stories/` except the QR address logic; the page links to the site with `siteLink()`; every settings key in the source starts with `paper.`
    - _Requirements: 23.1 to 23.4_

  - [x] 9.2 Write the code
    - Wire `emitWorker`, `manifestFor("paper", ...)`, `registerWorker("paper", navigator)` and the version stamp in `vite.config.ts`, `index.html` and `main.ts`. When `@tickertape/deploy` is missing, write only the version element and the stand-in of Requirement 23.5. Icons: use two plain 192 and 512 PNGs made with the kit's `pngDriver` from a drawn `Bitmap` of a stub, in `apps/brief/public/`. Say in the report that they are placeholders
    - _Requirements: 23.1 to 23.6_

- [x] 10. Checkpoint - Slice 1
  - Run `pnpm test`, then `pnpm --filter @tickertape/app-brief build`. All tests pass, including the Browser_Test at both viewports
  - Check by `git status --short` that no file in `kit/` changed
  - If any test fails, stop and say why, naming it. Do not ask the user for input

### Slice 2: weather

- [x] 11. Weather, read strictly
  - [x] 11.1 Write the tests
    - File: `apps/brief/test/fixtures/open-meteo-london-2026-12-01.json`: a copy of the real answer of 1 December 2026 (code 53, high 13.4, low 10.6, rain 100, wind 21.2), labelled as a sample in `apps/brief/test/fixtures/README.md`
    - File: `apps/brief/test/receipt/weather.property.test.ts`: valid random answers parse and print in words with no `null`, `undefined`, `NaN` or `-0`; invalid answers (wrong date, missing list, string for number, rain chance outside 0 to 100, `null`, text) give `{ ok: false }`; `weatherUrl` has the place's `timezone`, `start_date` and `end_date`, two-decimal coordinates and no key. **Property 11: Weather is read strictly and printed in words. Validates: Requirements 10.1 to 10.5**
    - File: `apps/brief/test/receipt/weather.unit.test.ts`: the fixture gives `Light drizzle` or the table's words for code 53, `High 13 C, low 11 C`, `Chance of rain 100 percent`, `Wind up to 21 km/h`, the word `forecast`, and the credit line `Weather data by Open-Meteo.com, CC BY 4.0.`; every code in the table has words; code 1234 gives `Conditions not available`
    - _Requirements: 10.1 to 10.5_

  - [x] 11.2 Write the code
    - File: `apps/brief/src/receipt/weather.ts` as `design.md` gives
    - _Requirements: 10.1 to 10.5_

- [x] 12. Fetching with Last_Good_Data
  - [x] 12.1 Write the tests
    - File: `apps/brief/test/fakes/fake-fetcher.ts` and `fake-storage.ts`
    - File: `apps/brief/test/receipt/data.property.test.ts` (weather part): random sequences of outcomes (good, bad, thrown, hang until aborted) and saved values (none, bad JSON, wrong date, wrong place, saved in the future, good): `loadWeather` returns `null` or data from a good answer for the same date and place; the age is `nowMs - fetchedAtMs`; with no good answer and no usable saved value it returns `null`; it never throws; a hang is ended after `timeoutMs`. The scan of Requirement 22.1 still passes. **Property 12: Data is never invented. Validates: Requirements 11.1 to 11.8, 10.8**
    - File: `apps/brief/test/receipt/data.unit.test.ts`: `formatAge(2520000)` is `42 min`, `formatAge(11400000)` is `3 h 10 min`, an age of 0 prints no line
    - _Requirements: 10.7, 10.8, 11.1 to 11.8_

  - [x] 12.2 Write the code
    - File: `apps/brief/src/receipt/data.ts` with `loadWeather`, `formatAge` and the saving, as `design.md` gives
    - _Requirements: 10.7, 10.8, 11.1 to 11.8_

- [x] 13. Weather on the paper and the page
  - [x] 13.1 Write the tests
    - Extend `build.property.test.ts` and `fits.property.test.ts`: with weather present the `weather` Section is second, has the place name, the credit line and, for old data, the age line; with none it is absent and the Fit says `No data for today.`; the budget never removes it
    - Extend `use-paper.unit.test.ts`: the page fetches once on open, once on each change of Place (a chosen city or a device place) and once on Print, with the fake Fetcher, and at no other time (typing a to-do or a note, or changing the budget, fetches nothing); a failing fetch still prints the paper
    - Extend `print.e2e.test.ts`: answer `https://api.open-meteo.com/v1/forecast*` with the fixture and `access-control-allow-origin: *` through `route.fulfill`; after Print the text copy holds `Weather in London` and `Open-Meteo`; the count of Open-Meteo requests is N when the page has opened and exactly N + 1 after the click; every `localStorage` key and cache name still starts with `paper` (`paper.weather` is among the keys). Add a second case where the route aborts: the paper still prints, and the text copy has no `Weather in`
    - _Requirements: 10.4, 10.5, 10.7, 10.9, 11.2, 11.3, 11.8, 16.3, 21.6, 21.9_

  - [x] 13.2 Write the code
    - Add the `weather` section function and add `"weather"` to `SECTIONS_BUILT`. Wire `loadWeather` into `usePaper.ts` on open, on each Place change and on Print (the real Fetcher is `fetch` there). Add the licence lines to `NOTICE` (Open-Meteo, CC BY 4.0, non-commercial)
    - _Requirements: 10.4 to 10.7, 10.9, 11.2, 11.3, 11.8, 16.3, 22.5_

- [x] 14. Checkpoint - Slice 2
  - Run `pnpm test` and `pnpm --filter @tickertape/app-brief build`. Everything passes, including the Browser_Test with weather and with no weather
  - If any test fails, stop and say why, naming it. Do not ask the user for input

### Slice 3: news

- [x] 15. The feed check
  - [x] 15.1 Write the test
    - File: `apps/brief/test/feeds-record.unit.test.ts`: `docs/research/morning-paper-feeds.md` exists, holds the words `access-control-allow-origin`, `CC BY-SA 4.0` and a line that starts `Verdict:` and ends with `usable` or `not usable`, plus a reason; when the verdict is `not usable` the test also checks that `apps/brief/src/receipt/news.ts` does not exist
    - _Requirements: 12.1, 12.2_

  - [x] 15.2 Do the check and write the record
    - With `curl -s -D - -o /dev/null -H "Origin: https://example.org" https://api.wikimedia.org/feed/v1/wikipedia/en/featured/2026/12/01`, record the status and the `access-control-allow-origin` header. Fetch the body and check that `news` and `onthisday` exist. Read the licence of Wikipedia's text from `https://en.wikipedia.org/wiki/Wikipedia:Copyrights` and note that CC BY-SA 4.0 needs credit, a link to the licence and a note of changes. Write all of it, with the date and time, in `docs/research/morning-paper-feeds.md`. Do the same check for Open-Meteo (header, no key, CC BY 4.0, non-commercial) in the same file
    - This `curl` is the only use of the network in the whole spec, and it is research, not a test
    - If the status is not 200, the header is missing or the licence does not allow this use, write `Verdict: not usable` and why, skip tasks 16 and 17 (tick them with the note `skipped: feed not usable`), and say in the record what Tony must decide. Never choose another source
    - _Requirements: 12.1, 12.2_

- [x] 16. News, read strictly
  - [x] 16.1 Write the tests
    - File: `apps/brief/test/fixtures/wikipedia-featured-2026-12-01.json`: a thinned copy of the real answer (`news` with 4 items with `story` and a `links` list of one, `onthisday` with 3 items), labelled as a sample
    - File: `apps/brief/test/receipt/news.property.test.ts`: `plainText` leaves no `<`, `>` or listed entity and collapses white space; `shortenHeadline` returns the text unchanged when it fits two lines, else a text that the kit lays out in two lines or fewer at that width, ends with `…`, is a word-boundary prefix of the original, and is never empty; for 20 to 48 columns. **Property 13: A headline is at most two lines and stays honest. Validates: Requirements 12.4 to 12.6**
    - File: `apps/brief/test/receipt/news.unit.test.ts`: the fixture gives three headlines and one "On this day" line with its year; no `news`, an empty list, stories that are only tags, and `null` give `{ ok: false }`; no `onthisday` leaves the line out and still succeeds; `newsUrl("2026-12-01")` ends `/2026/12/01`; the credit line holds `CC BY-SA 4.0` and `Headlines are shortened` whether or not a headline was cut. **Property 14: News is read strictly and credited. Validates: Requirements 12.4, 12.7, 12.8**
    - _Requirements: 12.3 to 12.8_

  - [x] 16.2 Write the code
    - File: `apps/brief/src/receipt/news.ts` as `design.md` gives
    - _Requirements: 12.3 to 12.8_

- [x] 17. News on the paper and the page
  - [x] 17.1 Write the tests
    - Extend the builder, Fits and use-paper tests: the `news` Section follows `weather`, the `onThisDay` Section follows it and is the first the budget removes, the budget never removes `news`, no data gives `No data for today.` for both, `loadNews` follows Property 12 (add its cases to `data.property.test.ts`)
    - Extend `print.e2e.test.ts`: answer `https://api.wikimedia.org/feed/v1/*` with the fixture; the text copy holds the first headline's first words, `Wikipedia` and `Headlines are shortened`; the count of Wikimedia requests is exactly one more after the click than before it
    - _Requirements: 11.2, 11.3, 12.7, 12.8, 12.10, 12.11, 15.2, 21.6, 21.9_

  - [x] 17.2 Write the code
    - Add the `news` and `onThisDay` section functions and their ids to `SECTIONS_BUILT`. Add `loadNews` to `data.ts` and wire it into `usePaper.ts`. Add the Wikipedia licence line to `NOTICE`
    - _Requirements: 11.2, 11.3, 12.7 to 12.11, 15.2, 22.5_

- [x] 18. Checkpoint - Slice 3
  - Run `pnpm test` and `pnpm --filter @tickertape/app-brief build`. Everything passes, including the Browser_Test with weather, news and neither
  - If any test fails, stop and say why, naming it. Do not ask the user for input

### Slice 4: the sudoku

- [x] 19. The puzzle
  - [x] 19.1 Write the tests
    - File: `apps/brief/test/receipt/sudoku.property.test.ts`: for every date from 2026-01-01 to 2027-12-31 (a loop), `puzzleFor` gives a valid solution, `givens` is the solution with squares emptied and no other change, 32 to 40 givens, and `countSolutions(givens, 2)` is 1; for random dates from 2000 to 2100 the same, and the same date gives equal puzzles. **Property 15: Every date has a puzzle with exactly one solution. Validates: Requirements 13.1 to 13.4** The test has an explicit timeout of 120,000 ms (the third argument of `it`). The date loop measures its own elapsed time and fails with the date it had reached if it passes 100,000 ms, so a slow `puzzleFor` fails fast. The random part runs `fc.assert(..., { numRuns: 100, interruptAfterTimeLimit: 15000, markInterruptAsFailure: true })`
    - File: `apps/brief/test/receipt/sudoku.unit.test.ts`: `countSolutions` of an empty grid with limit 2 is 2; of a known 17-given puzzle is 1; of a grid with two equal digits in a row is 0; `seededRandom(1)` gives the same first five numbers every run; two neighbouring dates give different puzzles
    - _Requirements: 13.1 to 13.4_

  - [x] 19.2 Write the code
    - File: `apps/brief/src/receipt/sudoku.ts` as `design.md` gives. Time one `puzzleFor` call in the test and say the figure in the report. If one call takes over 200 ms, stop and say so
    - _Requirements: 13.1 to 13.4_

- [x] 20. The picture
  - [x] 20.1 Write the tests
    - File: `apps/brief/test/receipt/sudoku-image.property.test.ts`: for the three widths and random dates, the Bitmap is no wider than the content width, a square is 40 dots at 384 and at most 48 elsewhere, the thick lines are 3 dots and the thin lines 1 dot, every given lies inside its square with a margin of at least 2 dots, and `toImageData` gives a PNG whose decoded dots equal the Bitmap; the picture put through the kit's `layout` and `render` as an `image` Part (alignment `center`, no `fill`, no `widthMm`) has the same dots as the Bitmap at the centred offset; `drawSolution` has 18-dot squares and digits at scale 2, and is 176 dots wide, at most 192 at 384. **Property 16: The sudoku picture is exact and big enough. Validates: Requirements 13.5 to 13.9**
    - File: `apps/brief/test/receipt/digits.unit.test.ts`: each of the digits 1 to 9 has a pattern of 5 by 7 with at least 5 ink dots, and no two digits have the same pattern
    - _Requirements: 13.5 to 13.9_

  - [x] 20.2 Write the code
    - Files: `apps/brief/src/receipt/digits.ts` and `sudoku-image.ts` as `design.md` gives. Use `createBitmap`, `setDot`, `fillRect` and `pngDriver` from `@tickertape/core`. Write a picture to `apps/brief/out/` with a small script `apps/brief/scripts/sudoku-sample.ts` and look at it at 58 mm and 80 mm. Say what you saw. `apps/brief/out/` must be git-ignored
    - _Requirements: 13.5 to 13.9_

- [x] 21. The sudoku on the paper
  - [x] 21.1 Write the tests
    - Extend the builder, Fits and budget tests: the `sudoku` Section follows `sky` and comes before the story; its variant leaves out yesterday's answer and gives a `shortened` Fit with the reason; it is the last of the four the budget removes; the page holds one `image` item for the sudoku and one for yesterday's answer; yesterday's answer equals `puzzleFor(addDays(date, -1)).solution` (read back from the picture's digits by comparing with `drawSolution`)
    - Extend `print.e2e.test.ts`: the text copy holds `Sudoku` and `Yesterday's answer`
    - _Requirements: 13.5 to 13.11, 15.2, 16.2_

  - [x] 21.2 Write the code
    - Add the `sudoku` section function with its variant, and its id to `SECTIONS_BUILT`
    - _Requirements: 13.5 to 13.11, 15.2, 16.2_

- [x] 22. Checkpoint - Slice 4
  - Run `pnpm test` and `pnpm --filter @tickertape/app-brief build`. Everything passes. Check the generated sudoku picture in the preview of the Browser_Test by saving a screenshot of `[data-testid="screen-paper"]` to `apps/brief/out/` and looking at it
  - If any test fails, stop and say why, naming it. Do not ask the user for input

### Slice 5: the story

- [x] 23. Choosing the story
  - [x] 23.1 Write the tests
    - File: `apps/brief/test/receipt/story.property.test.ts`: random lists of stories and dates: `pickStory` is stable, takes only shelf 1 (and ghost when asked), returns `null` for an empty list; over 14 consecutive dates with 7 stories each is chosen twice; `storyLines` keeps the text whole, one paragraph for each block between blank lines. **Property 17, choosing: Validates: Requirements 14.1, 14.2, 14.4**
    - File: `apps/brief/test/fakes/stories.ts`: a small list of fake `Story` objects (not the real stories)
    - _Requirements: 14.1, 14.2, 14.4_

  - [x] 23.2 Write the code
    - Files: `apps/brief/src/receipt/story.ts`; and in `apps/brief/src/stories.ts` check `loadPaperStories` against the real library when it exists
    - _Requirements: 14.1 to 14.5_

- [x] 24. The story on the paper
  - [x] 24.1 Write the tests
    - Extend the builder, Fits and budget tests: the `story` Section follows `sudoku`; when present, the reading text holds the story's text whole; it is the third the budget removes, and when removed no word of it remains; no story gives `No one-minute story in this build.`; the credit line holds the edition year and `Public domain`. **Property 17, on the paper. Validates: Requirements 14.4 to 14.7**
    - Extend `print.e2e.test.ts`: with the real library (or, when the library is missing, fake stories that enter only through a harness alias under `apps/brief/test/`, never `src/`) the text copy holds the story's title
    - _Requirements: 14.3 to 14.7, 15.2_

  - [x] 24.2 Write the code
    - Add the `story` section function and its id to `SECTIONS_BUILT`. Wire `loadPaperStories` into `usePaper.ts`
    - _Requirements: 14.3 to 14.7, 15.2_

- [x] 25. Checkpoint - Slice 5
  - Run `pnpm test` and `pnpm --filter @tickertape/app-brief build`. Everything passes
  - If any test fails, stop and say why, naming it. Do not ask the user for input

### Slice 6: the Daily Haunt

- [x] 26. Dark hours, the moon and the countdown
  - [x] 26.1 Write the dark hours tests
    - File: `apps/brief/test/receipt/dark-hours.unit.test.ts`: London on 2026-12-21 gives a night from about 17:15 to about 06:45 the next day (within 15 minutes of an almanac value named in the file); Tromsø on 2026-06-21 gives `none` and the line `It does not get fully dark tonight.`
    - _Requirements: 17.3, 17.4_

  - [x] 26.2 Write the dark hours code
    - File: `apps/brief/src/receipt/sun.ts`: `darkHours` and its line, as `design.md` gives, with the `shortcut` comment
    - _Requirements: 17.3, 17.4_

  - [x] 26.3 Write the moon tests
    - File: `apps/brief/test/receipt/almanac.ts`: add the new and full moon dates of 2026 from a published list, with the source named
    - File: `apps/brief/test/receipt/moon.property.test.ts`: `moonPhase` within one day of the table; for every date, `litPercent` from 0 to 100, one of eight names, `ageDays` from 0 up to 29.53. **Property 21: The moon and the countdown are right (moon half). Validates: Requirements 17.5**
    - _Requirements: 17.5_

  - [x] 26.4 Write the moon code
    - File: `apps/brief/src/receipt/moon.ts` as `design.md` gives, with the `shortcut` comment
    - _Requirements: 17.5_

  - [x] 26.5 Write the countdown tests
    - File: `apps/brief/test/receipt/countdown.property.test.ts`: `countdown` has `nights >= 0`, picks Halloween up to 31 October, Christmas Eve from 1 November to 24 December, the next Halloween after 24 December; `countdownLine` for 0 and 1 night. **Property 21: The moon and the countdown are right (countdown half). Validates: Requirements 17.7**
    - _Requirements: 17.7_

  - [x] 26.6 Write the countdown code
    - File: `apps/brief/src/receipt/countdown.ts` as `design.md` gives
    - _Requirements: 17.7_

- [x] 27. The Daily Haunt on the paper and the page
  - [x] 27.1 Write the tests
    - File: `apps/brief/test/receipt/haunt.property.test.ts`: for random inputs, with the switch on and off, the `weather`, `news`, `onThisDay`, `sudoku`, `storyStub`, `note` and `todos` Sections have the same words; the differences are exactly the masthead title, the `sky` heading and dark-hours line, the `moon` Section, the countdown, the story rule and the skin; with the switch off there is no moon, no countdown and no `The Dark Hours`; with the switch on and no ghost story the `story` Section is absent and the Fit says `No one-minute ghost story.`; a scan finds no test of a skin's `id` in `apps/brief/src/`. **Property 20: The Daily Haunt changes only what it should. Validates: Requirements 17.2 to 17.9**
    - Extend `views.unit.test.ts`: the switch named "Daily Haunt" exists, shows its state, and the page has the Halloween class when it is on; the haunt default follows the release flag and a saved choice wins
    - Extend `print.e2e.test.ts`: turn the switch on, press Print, and the text copy holds `The Daily Haunt` and `The Dark Hours`; turn it off and the text copy holds `The Morning Paper` and not `The Dark Hours`. Say in a comment that the library has no one-minute ghost story and so the story is left out in the first case
    - _Requirements: 16.3, 17.1 to 17.10_

  - [x] 27.2 Write the code
    - Add the `moon` section function and the countdown line, the Dark Hours heading and lines, the `ghostOnly` rule, the skin choice by `componentParts`, the switch and the Halloween look (CSS only, from the Machine's variables). Add `"moon"` to `SECTIONS_BUILT`
    - _Requirements: 17.1 to 17.10_

- [x] 28. Checkpoint - Slice 6
  - Run `pnpm test` and `pnpm --filter @tickertape/app-brief build`. Everything passes, with the switch on and off
  - If any test fails, stop and say why, naming it. Do not ask the user for input

### Finish

- [x] 29. Sweep the screen text and the scans
  - [x] 29.1 Write the tests
    - File: `apps/brief/test/receipt/text.property.test.ts`: for random inputs at the three widths and both editions, every line the builders make has no em dash, no `!`, no `null`, `undefined` or `NaN`, and every character is in `bodyFont.characters` (except text the visitor typed, which the kit's character rules handle); every string in `ui/text.ts` and `receipt/words.ts` passes. **Property 23, lines: Every fixed string follows the style rules. Validates: Requirements 20.1 to 20.5, 2.9**
    - File: `apps/brief/test/network-scan.unit.test.ts` (it skips itself and `source-scan.unit.test.ts`, which name the strings they search for): **Property 25: Nothing reaches the network from a test. Validates: Requirements 1.3, 1.7, 22.1**
    - _Requirements: 1.3, 1.7, 2.9, 20.1 to 20.5, 22.1_

  - [x] 29.2 Fix what the tests found
    - Change the strings or the builders, never the tests. If there is nothing to fix, write `nothing to fix` in the commit message of the tests
    - _Requirements: 2.9, 20.1 to 20.5_

- [x] 30. Write the stage record
  - [x] 30.1 Add the record
    - File: `records/<date>-morning-paper.md`, in the shape of `records/2026-12-01-receipt-layout.md`: result, test counts before and after, what was built, the task and commit table, what each property test caught, what surprised us, anything cut and why
    - It must say: which stub case was built (Big_Stub or Fallback_Stub) and why; whether `@tickertape/deploy` and `@tickertape/story-library` were on the branch (if `@tickertape/deploy` was missing: that there is no service worker and Requirements 23.2 and 23.6 are unmet); the news check verdict; that the page fetches weather and news once on open and on each Place change as well as on Print, which departs from Tony's answer and which he may change (Decision 4); the Daily Haunt default (Decision 6); that the Browser_Test needs `pnpm exec playwright install chromium` and that the publish workflow needs the same step before `pnpm test` (the orchestrator adds it to the publish workflow); that the kit's device key was changed to `<appName>:device` as a bug fix to stage 3 (Research 14), and that the Browser_Test checks every key and cache name starts with `paper`; that there is no one-minute ghost story; the real length in centimetres of a full paper at 58 mm and 80 mm, measured from `lengthCm` (not guessed); and that the Machine looking the same as the Story dispenser's needs Tony's eye
    - State only what was measured, and label the rest as estimates
    - _Requirements: 25.1 to 25.4_

- [x] 31. Final checkpoint - Ensure all tests pass
  - Check that these exist: `apps/brief/src/receipt/build.ts`, `sections.ts`, `budget.ts`, `fits.ts`, `capabilities.ts`, `todos.ts`, `sun.ts`, `store.ts`, `cities.ts`, `date.ts`, `weather.ts`, `data.ts`, `sudoku.ts`, `sudoku-image.ts`, `story.ts`, `moon.ts`, `countdown.ts`, `apps/brief/src/ui/App.ts`, `apps/brief/test/e2e/print.e2e.test.ts`, `docs/research/morning-paper-feeds.md` and the record. `news.ts` exists unless the verdict was `not usable`
  - Run `pnpm test`, then `pnpm --filter @tickertape/app-brief build`, then `git status --short` and check that nothing under `kit/` or `apps/brief/out/` is listed
  - Push the branch with `git push origin <branch>`. Never push `master`
  - If any test fails, a command fails, or a file is missing, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test and the Browser_Test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task names the requirements it covers, for traceability
- This spec changes nothing in `kit/`. If a task needs a kit function that is missing, stop and say which spec adds it
- If `stub-additions` is built, the paper uses its big stubs and tear cuts with no code change, because the probes find them (Requirement 7.2). If it is not, the Fallback_Stub and the line of characters are used, and the record says so
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- Never run the publish workflow, never push `master`, never use `git stash`
- The only network use in the whole spec is the `curl` of task 15.2. Tests use fakes, and the Browser_Test blocks every host but `127.0.0.1`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "2.3", "2.5", "3.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["2.4"] },
    { "id": 5, "tasks": ["2.6"] },
    { "id": 6, "tasks": ["3.2"] },
    { "id": 7, "tasks": ["4.1", "5.1"] },
    { "id": 8, "tasks": ["4.2", "5.2"] },
    { "id": 9, "tasks": ["6.1"] },
    { "id": 10, "tasks": ["6.2"] },
    { "id": 11, "tasks": ["7.1"] },
    { "id": 12, "tasks": ["8.1"] },
    { "id": 13, "tasks": ["8.2"] },
    { "id": 14, "tasks": ["8.3", "8.4", "8.5", "8.6"] },
    { "id": 15, "tasks": ["8.7"] },
    { "id": 16, "tasks": ["9.1"] },
    { "id": 17, "tasks": ["9.2"] },
    { "id": 18, "tasks": ["10"] },
    { "id": 19, "tasks": ["11.1"] },
    { "id": 20, "tasks": ["11.2"] },
    { "id": 21, "tasks": ["12.1"] },
    { "id": 22, "tasks": ["12.2"] },
    { "id": 23, "tasks": ["13.1"] },
    { "id": 24, "tasks": ["13.2"] },
    { "id": 25, "tasks": ["14"] },
    { "id": 26, "tasks": ["15.1"] },
    { "id": 27, "tasks": ["15.2"] },
    { "id": 28, "tasks": ["16.1"] },
    { "id": 29, "tasks": ["16.2"] },
    { "id": 30, "tasks": ["17.1"] },
    { "id": 31, "tasks": ["17.2"] },
    { "id": 32, "tasks": ["18"] },
    { "id": 33, "tasks": ["19.1", "20.1"] },
    { "id": 34, "tasks": ["19.2"] },
    { "id": 35, "tasks": ["20.2"] },
    { "id": 36, "tasks": ["21.1"] },
    { "id": 37, "tasks": ["21.2"] },
    { "id": 38, "tasks": ["22"] },
    { "id": 39, "tasks": ["23.1"] },
    { "id": 40, "tasks": ["23.2"] },
    { "id": 41, "tasks": ["24.1"] },
    { "id": 42, "tasks": ["24.2"] },
    { "id": 43, "tasks": ["25"] },
    { "id": 44, "tasks": ["26.1", "26.3", "26.5"] },
    { "id": 45, "tasks": ["26.2", "26.4", "26.6"] },
    { "id": 46, "tasks": ["27.1"] },
    { "id": 47, "tasks": ["27.2"] },
    { "id": 48, "tasks": ["28"] },
    { "id": 49, "tasks": ["29.1"] },
    { "id": 50, "tasks": ["29.2"] },
    { "id": 51, "tasks": ["30.1"] },
    { "id": 52, "tasks": ["31"] }
  ]
}
```
