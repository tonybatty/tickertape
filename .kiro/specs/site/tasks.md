# Implementation Plan: Site

## Overview

All code goes in `site/` (TypeScript, one Vite page). Tests go in `site/test/`, and the root `vitest.config.ts` already picks them up. The spec changes three things outside `site/`: `pnpm-lock.yaml` (the one new dependency, `playwright`), the install step in `.github/workflows/ci.yml` (and in `.github/workflows/publish.yml` if it exists), and `records/`. It changes no kit file, no app file and no other spec.

This is stage 9. It is built after the component library, browser printing, the deploy workflow and both apps. Task 1 checks that they are there and stops if they are not.

Order of work: check the parts and set up the package; write the page text as data; write the hello document and the function that makes the receipt; write the page filler; write the browser-missing helper; then the page itself (tests first, then the page); then the CI step and the stage record.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: site, Property N: ...` tag on each. A test that is named after its property says so in its name. The browser tests are examples, not random, and carry the same tag.

Every test task is required. Within each task the test sub-tasks come first.

Run `pnpm test` from the repo root for every checkpoint. The browser test needs Chromium: run `pnpm --filter @tickertape/site exec playwright install chromium` once on a machine that has not got it. If it is missing, the test fails with that command in its message.

Never run, trigger or start a workflow. Never run `gh workflow run`. Never push `master`.

## Tasks

- [x] 1. Check the parts and set up the package
  - [x] 1.1 Write the tests
    - File: `site/test/package.unit.test.ts`: `site/package.json` has the name `@tickertape/site`, the scripts `dev`, `build` and `preview`, `playwright` in `devDependencies`, `@tickertape/core`, `@tickertape/web` and `@tickertape/deploy` as `workspace:*` in `dependencies`, and `vue` and `vite`; it has no other dependency than those; `site/tsconfig.json` includes `src`, `test` and `vite.config.ts`
    - _Requirements: 10.1, 11.1, 11.8, 11.9_

  - [x] 1.2 Check the parts, then add the package pieces
    - First check that these exist, and stop and report which is missing, without writing a stand-in: `kit/core/src/components/index.ts` with `COMPONENTS` listing `masthead`, `ornament` and `tickList`; `kit/web/src/vue/index.ts` with `ScreenPrinter` and `usePrinting`; `kit/web/src/dom/index.ts` with `browserReducedMotion`; `kit/deploy/src/index.ts` with `viteSettings`, `siteLink`, `appLink`, `readBuildVersion`, `formatVersion` and `stampPage`; `apps/stories/index.html` and `apps/brief/index.html`, each with a `build` script in its `package.json`; and `apps/brief/src/receipt/sections.ts` with a `SECTION_ORDER` array. Read `kit/web/src/vue/`, `kit/web/src/dom/` and `kit/deploy/src/` and write the real names in the stage record where they differ from the design. In particular, `screenProps`, `onSkip`, `onTear`, `finishFeed`, `browserEnv`, `generic58` and the props of `ScreenPrinter` in the design's `main.ts` are guesses. They are not yet checked against the built `kit/web` code. Check each one, and use the real name wherever it differs, in `main.ts` and in the tests
    - Edit `site/package.json` and `site/tsconfig.json` as task 1.1 says. Run `pnpm add -D playwright --filter @tickertape/site`, then `pnpm install --frozen-lockfile`. Check with `pnpm --filter @tickertape/site exec playwright --version` that the version has the `clock` API (1.45 or later). Do not run `playwright install` in a script that `pnpm install` runs
    - Change no other package's `package.json`
    - _Requirements: 10.1, 11.1, 11.8, 11.9, 12.1, 12.2, 12.3_

- [x] 2. Write the page text as data
  - [x] 2.1 Write the tests
    - File: `site/test/copy.property.test.ts`: for every string in `SITE_TEXT`, `REPO_STEPS` and `BROWSER_LINE`, assert no em dash or en dash, no `!`, no `null`, `undefined` or `NaN`, no empty string, and none of the banned words. The text of each App_Card link (`storiesLink`, `paperLink`) starts with `Open`; the footer link texts are not held to this. The rules also run on `paperLineFor` output for every subset of the ids. **Property 7: Every sentence of the page follows the style. Validates: Requirements 7.6, 13.2, 13.6**
    - File: `site/test/claims.property.test.ts`: none of `pnpm add`, `npm install`, `npm i `, `yarn add`, `npx` in any string; every `pnpm <word>` in `REPO_STEPS` is `install`, `test` or a script of the root `package.json` read from disk; every `pnpm --filter <name> <script>` names a workspace package and a script that exists; every `@tickertape/<name>` is the `name` of a `package.json` under `kit/*`, `apps/*`, `site` or `story-library`; the `git clone` address equals `REPO_URL`; no printer model name unless a file in `records/` holds the model name and the words `printed` and `worked`. **Property 8: The page claims only what is true. Validates: Requirements 7.1, 7.2, 7.3, 7.5, 7.6**
    - File: `site/test/browser-line.property.test.ts`: `BROWSER_LINE` holds each of Chrome, Edge, Opera, Safari and Firefox exactly once, holds `computer`, `Android` and `no printer`, has Chrome, Edge and Opera before the word `but` and Safari and Firefox after it, ends with `cannot.`, and is exactly two sentences. **Property 9: The browser line names the right browsers. Validates: Requirements 9.2, 9.3, 9.4, 9.5**
    - File: `site/test/paper-line.property.test.ts`: for random subsets of the ids `weather`, `news`, `todos`, `sudoku`, `story` and some other ids, `paperLineFor` names a claim word only for an id in the subset, keeps the order of `PAPER_CLAIMS`, and joins as "a, b and c"; for no claimable id it returns an error. **Property 19: The Morning Paper line claims only what the app has. Validates: Requirements 2.2, 2.5, 2.6**
    - File: `site/test/copy.unit.test.ts`: the exact `BROWSER_LINE` of the design, four entries in `REPO_STEPS` in the design's order, `REPO_URL` equal to `https://github.com/tonybatty/tickertape`, and every key the design's table lists in `SITE_TEXT`
    - _Requirements: 2.2, 2.5, 2.6, 7.1, 7.2, 7.3, 7.5, 7.6, 9.2, 9.3, 9.4, 9.5, 13.2, 13.6_

  - [x] 2.2 Write the page text
    - File: `site/src/copy.ts`: `SITE_TEXT`, `REPO_URL`, `REPO_STEPS` (each `{ text, kind }`) and `BROWSER_LINE`, with the strings of the design. Use British English. Read `.kiro/steering/writing-style.md` first. Add `PAPER_CLAIMS` and the pure `paperLineFor(ids)` of the design. The Morning Paper line is not typed by hand: `tickertapePage` (task 6.4) reads the Section ids from `apps/brief/src/receipt/sections.ts` at build and calls `paperLineFor`, so the card claims only what the app ships. The line names the Daily Haunt only if `apps/brief` holds the switch (check its source), and the stage record says which
    - Use no clock and no randomness
    - _Requirements: 1.2, 2.2, 2.5, 2.6, 7.2, 9.2, 9.3, 9.4, 9.5_

- [x] 3. Write the hello document and the receipt
  - [x] 3.1 Write the tests
    - File: `site/test/hello-receipt.property.test.ts`: for the widths 384, 512 and 576 dots (a profile from `withPrintWidth` or the `PROFILE_58MM`, `PROFILE_80MM` pair), `makeHello` returns `ok: true` and reports no layout note that says text was cut. **Property 6: The hello receipt works at every paper width. Validates: Requirements 3.8**
    - File: `site/test/hello-receipt.unit.test.ts`: at 384 dots, `makeHello` succeeds; `page.plainText` holds `Tickertape`; two calls give equal bitmaps and equal bytes; the bitmap is 384 dots wide; `paperFromBytes(bytes, bytes.length, profile)` equals the bitmap; at most 4,000 rows high; `height / feedDotsPerSecond` of the `generic-58mm` profile is 2 seconds or less; the last inked row is within 50 rows of the end (the kit leaves 41 blank rows); for every row count `n` below the height with ink in the rows from `n` on, the bitmap cut at `n` differs from the whole. **Properties 4 and 5: The hello receipt is the kit's output for the Hello_Document; The hello receipt is quick and ends in ink. Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.2**
    - File: `site/test/hello-document.unit.test.ts`: `site/src/hello-document.ts` has 24 lines or fewer, exports `helloDocument` only, contains the piece names `masthead` and `ornament` and one more name from `COMPONENTS`, contains no `function` and no top-level call, and `hello-receipt.ts` imports `./hello-document` (read as text)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.2, 6.3, 6.4_

  - [x] 3.2 Write the hello document and `makeHello`
    - File: `site/src/hello-document.ts`: as the design says, at most 24 lines, `helloDocument` only. Read the pieces in `kit/core/src/components/` first and use their real option names and values. Make the receipt end with an `ornament` and then `cut`, and check the last inked row is within 50 rows of the end; if `cut` leaves blank paper, put the ornament last and say so in the record
    - File: `site/src/hello-receipt.ts`: `makeHello(device)`, as the design says, never throwing, naming the failed step. Use `halloweenSkin`
    - Run the whole of `kit/core/test/` and check it passes unchanged
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.2, 6.3, 6.4_

- [x] 4. Write the page filler
  - [x] 4.1 Write the tests
    - File: `site/test/fill-page.property.test.ts`: for random values, including text with `<`, `>`, `&`, quotes, `%TOKEN%` look-alikes and line breaks, `fillPage` gives a page whose placed text, decoded with the five entities, equals the value, holds no raw `<` from the value, and does not replace a value a second time; a token missing from the page, a token left over (other than `%BUILD_VERSION%`) and an empty value each fail and name the token. **Property 3: Filling a page keeps every character of a value. Validates: Requirements 6.2, 6.8, 11.4**
    - File: `site/test/fill-page.unit.test.ts`: a hand-made page with two tokens; a value that holds `<script>alert(1)</script>`, which comes out escaped; a value that holds `%OTHER%`, which stays as text
    - _Requirements: 6.2, 6.8, 11.4_

  - [x] 4.2 Write the filler
    - File: `site/src/fill-page.ts`: `escapeHtml` and `fillPage`, as the design says. Use one pass over the page and no clock
    - _Requirements: 6.2, 6.8, 11.4_

- [x] 5. Write the browser-missing helper
  - [x] 5.1 Write the tests
    - File: `site/test/launch.unit.test.ts`: a fake launcher that throws an error whose text holds `Executable doesn't exist at /somewhere` gives an error whose message equals `BROWSER_MISSING_MESSAGE`, holds the exact command `pnpm --filter @tickertape/site exec playwright install chromium`, and holds none of the original text; a launcher that throws `other` rethrows the same error; a launcher that returns a fake browser returns it. **Property 15: A missing browser gives a clear message. Validates: Requirements 10.4**
    - _Requirements: 10.4_

  - [x] 5.2 Write the helper
    - File: `site/test/helpers/launch.ts`: `launchOrExplain`, `isMissingBrowser` and `BROWSER_MISSING_MESSAGE`, as the design says. The message names the browser, then the numbered steps, in plain words
    - _Requirements: 10.4_

- [x] 6. Build the page
  - [x] 6.1 Write the source tests
    - File: `site/test/index-source.unit.test.ts`: `site/index.html` has `lang="en"`, one `<h1>` whose text is `Tickertape`, a `<p class="lede">` holding the token `%SENTENCE%`, the landmarks `<header>`, `<main>` and `<footer>`, the tokens of the design, an element with `data-build-version` and `%BUILD_VERSION%`, a `<ul>` with two `.app-card` items in the order stories, paper, an element `data-hello-paper`, and a `<pre tabindex="0"><code>%HELLO_CODE%</code></pre>`; the `<h1>` comes before the first `.app-card` in the source. **Property 1 (source half): the name and the sentence are in the page. Validates: Requirements 1.1, 1.5, 2.1, 6.7, 13.1**
    - File: `site/test/runtime-scan.unit.test.ts`: no file in `site/src/` holds `serviceWorker`, `fetch(`, `XMLHttpRequest`, `WebSocket` or an `https://` address other than `REPO_URL`; no import in `site/` (outside `test/`) uses a path into `kit/`; `main.ts` imports from `@tickertape/web/vue` only `ScreenPrinter` and `usePrinting`, so no other Control is on the Page (Requirement 4.3); no file in `site/` outside `test/` holds the string `/tickertape/` (apart from `index.html` comments that the scan test names, if any; there should be none). **Property 16 (source half): Version, tokens and runtime stay clean. Validates: Requirements 8.7, 11.5, 11.6, 11.8**
    - File: `site/test/contrast.property.test.ts`: read `--ink`, `--paper`, `--ground` and `--link` from `site/src/style.css`; each pair named in the design is 4.5 to 1 or better by the WCAG formula; the helper `contrast(a, b)` is checked on black and white (21) and on equal colours (1). **Property 17: Text is readable. Validates: Requirements 13.3**
    - _Requirements: 1.1, 1.5, 2.1, 4.3, 6.7, 8.7, 11.5, 11.6, 11.8, 13.1, 13.3_

  - [x] 6.2 Write the built-page tests
    - File: `site/test/helpers/build-site.ts` and `site/test/helpers/page-facts.ts`, as the design says: `buildSite`, `servePreview`, `readLinks`, `readAnchors`, `classifyLink`, `readCodeBlock`, `decodeEntities` and `contrast`. `buildSite` also builds `apps/stories` and `apps/brief` with the Vite JS API into their own temporary folders and returns their file lists. Give each helper a small unit test in `site/test/helpers/page-facts.unit.test.ts` first: `readLinks` finds an `href` and a `src`, `readAnchors` gives `href`, `rel`, `target` and text, `classifyLink` accepts a file, an app whose build output has an `index.html` and refuses an app whose output has none, accepts a repo path that exists and refuses a missing file, `mailto:`, an empty value, another host and a `#id` with no target; `decodeEntities` undoes the five entities
    - File: `site/test/built-page.test.ts`: build once in `beforeAll` (timeout 120 seconds). Check that every Link is `file`, `app` or `repo` with no defect, that the page links to `appLink("stories")` and `appLink("paper")`, that each app's build output (built in the same `beforeAll`) holds an `index.html`, and that every `<a>` to another site has `rel` with `noopener` and no `target="_blank"` (Requirement 8.6). The built output has no `404.html` (Requirement 11.7). Two builds of the same source give byte-equal pages once the Version_Text is removed (Requirement 14.2, with a 120,000 ms timeout). The built JavaScript holds the app name `tickertape-site` and calls no storage method other than through `usePrinting` (a scan for `localStorage`, `sessionStorage` and `indexedDB` outside the kit's code finds none) (Requirement 4.4). Every claim in `SITE_TEXT` and `REPO_STEPS` is checked against the repository: each command named exists as a root `package.json` script or a `pnpm` built-in, and no text says `pnpm add`, `npm install @tickertape` or `published` (Requirement 7.7). **Property 10: Every link goes somewhere. Validates: Requirements 2.3, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 11.3.** The other checks validate Requirements 4.4, 7.7, 11.7 and 14.2.
    - In the same file: the decoded text of the Code_Block equals `site/src/hello-document.ts` less one trailing newline; the `<h1>` and `.lede` are in the built `index.html` bytes, with the sentence equal to `SITE_TEXT.sentence`; the Browser_Line text equals `BROWSER_LINE` and is in the bytes; the `<pre>` has `tabindex="0"` and is inside a `<figure>` whose `<figcaption>` text equals `SITE_TEXT.helloCaption` (Requirement 6.7); each `REPO_STEPS` entry of kind `command` is the whole text of one `<code>` element, in order, inside the `<ol>` of the steps (Requirement 7.4); the Morning Paper card line equals `paperLineFor` of the ids in `apps/brief/src/receipt/sections.ts`, and a build with `briefSectionsPath` set to a file with no `sudoku` gives a card line without `sudoku`. Every test in this file that runs its own extra Vite build (the changed-character build, the empty-file build and the `briefSectionsPath` build) passes an explicit timeout of 120,000 ms as the third argument of `test(...)`; none relies on the 5 second default. **Property 1 (built half), Property 2: The code shown is the code that runs, Property 8 (built half) and Property 19. Validates: Requirements 1.1, 1.2, 2.2, 2.5, 6.2, 6.5, 6.6, 6.7, 7.4, 9.1**
    - In the same file: a second build in another temporary folder, with the content of `hello-document.ts` read through a test-only option that swaps in text with one changed character (the plugin takes the file path from an option named `helloDocumentPath`, default `site/src/hello-document.ts`, and resolves the import `./hello-document` to the same file, so the changed character also runs), shows that character in the Code_Block. And a build with that path pointing at an empty file fails and names the file. **Property 2. Validates: Requirements 6.2, 6.8**
    - In the same file: no `%` token remains; one `[data-build-version]` element whose text equals `formatVersion` of the version given by `TICKERTAPE_COMMIT` and `TICKERTAPE_COMMIT_DATE` set for the build; no `sw.js` and no `manifest` file; the page holds none of the claim strings of Property 8. **Property 16 (built half). Validates: Requirements 7.1, 11.2, 11.4, 11.5**
    - _Requirements: 1.1, 1.2, 2.2, 2.3, 2.5, 6.2, 6.5, 6.6, 6.7, 6.8, 7.1, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 6.3 Write the browser test
    - File: `site/test/page.browser.test.ts`: as the design says. One Chromium browser and one preview server for the file, started in `beforeAll` through `launchOrExplain` and `servePreview`, closed in `afterAll` in a `finally`. Use `canvasToBitmap(page, 384)` from `page-facts.ts` and the expected bitmap from `paperFromBytes` of the bytes of `makeHello`. `canvasToBitmap` works out `scale = canvas.width / 384` (a whole number, else it fails and names the numbers), checks each Tile's height is a multiple of `scale`, reads the one pixel at `x * scale + floor(scale / 2)`, `y * scale + floor(scale / 2)` for each dot, and counts the dot as dark when that pixel's alpha is above 0 and its red is below 128 (the builder replaces 128 with the middle of the real ink and paper colours of `canvasSurface` if they differ). Set the timeouts in the file: `const BROWSER_TEST_TIMEOUT = 60_000` as the third argument of every `test`, 120,000 for `beforeAll`, 30,000 for `afterAll`, and `{ timeout: 5000 }` on each canvas wait
    - Test "name and sentence before the receipt finishes, one tap finishes it": with the clock held, find the `<h1>` `Tickertape` and the lede text; check the canvas differs from the expected bitmap; click once on the first canvas Tile inside `[data-hello-paper]`; wait up to 5 seconds for the canvas to equal the expected bitmap; click again and check it is unchanged; check that the page has no `button` and that `[data-hello-paper]` holds no `input`, `select`, `textarea`, `[role="status"]`, `[role="progressbar"]` or element whose class holds `status` or `ruler`, before and after the tap (Requirement 4.3; read `kit/web/src/vue/` for the Control's real class names and write them in). **Property 11: A tap finishes the feed, once. Validates: Requirements 4.1, 4.3, 5.1, 5.5, 10.5**
    - Test "text copy": in the same three situations (before the tap, after it, reduced motion), the text of `[data-hello-paper]` holds every non-blank line of `page.plainText` in order, and the canvas Tiles have `aria-hidden="true"`. **Property 12: The text copy is whole in every case. Validates: Requirements 5.3, 5.4, 10.9**
    - Test "reduced motion": context option `reducedMotion: "reduce"`, clock held, no click: the canvas equals the expected bitmap. With the option off and the clock held, it does not. **Property 13: Reduced motion skips the feed. Validates: Requirements 5.2, 10.7**
    - Test "scripts off": `javaScriptEnabled: false`: the `<h1>`, the lede, both `.app-card` items, the Browser_Line and the Code_Block are visible. **Property 1 (browser half). Validates: Requirements 1.1, 10.6**
    - Test "two cards on a laptop": at 1366 by 768 and at 1280 by 720, before and after the tap, each `.app-card` `boundingBox()` is inside the window and the page has not scrolled (`window.scrollY` is 0); the cards are in the order stories, paper; at 1366 by 768 and at 1280 by 720 the `<h1>` and `.lede` boxes are inside the window and end above the first card (Requirement 1.4), and the receipt's first canvas Tile starts to the right of both cards; at 320 pixels wide `scrollWidth <= clientWidth`. This replaces the by-eye check. **Property 14: Both cards are in view on a laptop. Validates: Requirements 1.4, 2.1, 2.4, 10.8, 13.4**
    - Test "layout order": at 1280 by 720 the Code_Block is in the receipt's column (its `x` is at or right of the receipt's `x`, and right of both cards) and below the receipt; at 600 by 900 the top-to-bottom order is `<h1>`, receipt, first card, second card, Browser_Line, Code_Block (Requirement 6.1). The same test checks that the `<figcaption>` is visible with the text `SITE_TEXT.helloCaption` and that `pre.focus()` makes it `document.activeElement` (Requirement 6.7). **Property 14 (layout order) and Property 2 (caption and focus). Validates: Requirements 6.1 (Property 14), 6.7 (Property 2)**
    - Test "draw failure": build a second site into another temporary folder with `helloDocumentPath` set to a test file whose document holds the part `{ "name": "noSuchPart" }`, serve it, and check `[data-hello-paper]` shows `SITE_TEXT.drawFailed` while the `<h1>`, lede, both cards, all links and the Code_Block are still in the page. Close its server in `finally`. **Property 18: A failed draw keeps the rest of the page. Validates: Requirements 4.5**
    - Every test reaches only `127.0.0.1`. Route any other request to a failure (`page.route`) so that a stray fetch fails the test
    - _Requirements: 1.1, 1.4, 2.1, 2.4, 4.1, 4.3, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.7, 10.2, 10.3, 10.5, 10.6, 10.7, 10.8, 10.9, 13.4, 14.1_

  - [x] 6.4 Write the page
    - File: `site/index.html`, `site/src/style.css`, `site/src/main.ts` and `site/vite.config.ts`, as the design says. The tests of 6.1 to 6.3 are the check. In `vite.config.ts` take `base` and `define` from `viteSettings("site", version)`, take `version` from `readBuildVersion`, add the plugin `tickertapePage` (reads `helloDocumentPath` and resolves `./hello-document` to it when set, reads the Section ids from `briefSectionsPath` and builds the Morning Paper line with `paperLineFor`, escapes, `fillPage`, `stampPage`), and stop the build with a clear message when any of these fails
    - Use only `@tickertape/*` package names for kit imports. Put no address in any file; the links come from `siteLink()` and `appLink`. Mount the `ScreenPrinter` Control only, start the print in `onMounted`, pass `reducedMotion: browserReducedMotion`, and run `finishFeed` on `skip`. Use the app name `tickertape-site`
    - Add no service worker and no manifest, and write no `404.html`
    - Run `pnpm --filter @tickertape/site build`. The layout at 1280 by 720 is checked by the browser test of task 6.3, not by eye
    - _Requirements: 1.1 to 1.5, 2.1 to 2.6, 3.1 to 3.4, 4.1 to 4.5, 5.1 to 5.5, 6.1 to 6.8, 7.1 to 7.4, 8.1 to 8.7, 9.1, 11.1 to 11.9, 13.1 to 13.6_

- [x] 7. Checkpoint - the page works
  - Check that `site/src/` holds `copy.ts`, `hello-document.ts`, `hello-receipt.ts`, `fill-page.ts`, `main.ts` and `style.css`, that `site/index.html` and `site/vite.config.ts` exist, and that `site/test/page.browser.test.ts` exists
  - Run `pnpm test`. If any test fails, or a file or export is missing, stop and say why, naming the failing tests or the missing item. Do not ask the user for input. If the failure is the missing-browser message, run `pnpm --filter @tickertape/site exec playwright install chromium` and run `pnpm test` again
  - Run `pnpm --filter @tickertape/site build` and check that `git status --short` lists nothing under `site/dist/`

- [x] 8. Install the browser in CI
  - [x] 8.1 Write the tests
    - File: `site/test/ci.unit.test.ts`: `.github/workflows/ci.yml` has a step whose `run` holds `playwright install` and `chromium`, after the `pnpm install --frozen-lockfile` step and before the `pnpm test` step. IF `.github/workflows/publish.yml` exists, THEN its `check` job has the same, and the file's only trigger is still `workflow_dispatch`. No file under `.github/workflows/` holds `gh workflow run`
    - _Requirements: 10.10_

  - [x] 8.2 Add the steps
    - Edit `.github/workflows/ci.yml`: add the step `pnpm --filter @tickertape/site exec playwright install --with-deps chromium` after `pnpm install --frozen-lockfile` and before `pnpm test`. If `.github/workflows/publish.yml` exists, add the same step to its `check` job in the same place. Change nothing else in either file
    - If `kit/deploy/test/` has a text check of the publish workflow (`checkWorkflowText`), run it and check that it still passes. If it fails because of the new step, stop and say why. Do not edit that test
    - **Do not run the workflow. Do not run `gh workflow run`, `gh api`, or any call that starts it. Do not push to `master`**
    - _Requirements: 10.10, 12.3_

- [x] 9. Write the stage record
  - [x] 9.1 Add the record
    - File: `records/<date>-site.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what the tests caught, what surprised us, anything cut and why
    - Say whether the browser test ran in CI (it cannot be known until a push runs it, so say "not known" if it has not), that Chromium only was tested, that Opera was not tested and the Browser_Line repeats the roadmap, that the sentence, card lines and example document are first drafts for Tony to change, and which kit names differed from the design
    - List what Tony does: make the repository public, turn Pages on, set `origin` in `kit/deploy/site.config.json`, press "Run workflow", then open the live page and click each link, check the Version_Text, and add a Video link by hand when the video exists
    - State only what was measured, and label anything else as an estimate. Give the hello receipt's real height in dots and its feed time at `feedDotsPerSecond`, from the test
    - _Requirements: 7.7, 14.3, 14.4, 14.5_

- [x] 10. Final checkpoint - Ensure all tests pass
  - Check that these exist: `site/package.json`, `site/index.html`, `site/vite.config.ts`, every file of `site/src/` named in the design, `site/test/page.browser.test.ts`, `site/test/built-page.test.ts`, and `records/<date>-site.md`
  - Run `pnpm test`, then check that `git status --short` lists nothing under `site/dist/` or `out/`
  - Check that no file outside `site/`, `pnpm-lock.yaml`, the two workflow files named in task 8 and `records/` changed (`git diff --stat master`)
  - Check that no command in the tree starts the publish workflow
  - If any test fails, a file is missing or a check fails, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test and every browser test
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task names the requirements it covers, for traceability
- The site is one page. It has no settings, no service worker and no `404.html`
- The agent never starts the publish workflow. Only Tony does
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- If a kit, deploy or app name differs from this spec, use the real name and say so in the record (Requirement 12.2)
- Never show a link that goes nowhere, and never hide an app card to pass a test. If an app is not built, stop and say so
- Add no Video link. Tony adds it when the video exists

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "3.1", "4.1", "5.1"] },
    { "id": 3, "tasks": ["2.2", "3.2", "4.2", "5.2"] },
    { "id": 4, "tasks": ["6.1", "6.2", "6.3", "8.1"] },
    { "id": 5, "tasks": ["6.4", "8.2"] },
    { "id": 6, "tasks": ["7"] },
    { "id": 7, "tasks": ["9.1"] },
    { "id": 8, "tasks": ["10"] }
  ]
}
```
