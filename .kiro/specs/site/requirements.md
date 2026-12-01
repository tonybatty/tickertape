# Requirements Document

## Introduction

This spec covers stage 9 of the roadmap: the site. It is one page, in `site/`, served at `/tickertape/`. The page opens with a receipt that says hello. The kit makes the receipt from a real receipt document, with the same pipeline and the same screen printer as the two apps. The few lines of that document are shown next to the receipt. That is the pitch: this small document made that receipt.

The page does five things. It says what Tickertape is, as real text, from the first moment. It links to both apps, with the two app cards in view on a laptop with no scrolling. It prints the hello receipt by itself, quickly, and lets a tap or the device's reduced-motion setting skip the feed. It shows how to use the kit from the repository, with no claim that is not true. It says in one line that both apps work with no printer, and which browsers can print over USB.

The site is not an app. It builds no receipt for a user's own data and has no settings. It registers no service worker, so a new build shows at once (`.kiro/specs/deploy-workflow/`, Requirement 7.6).

This spec builds on three others. It needs the component pieces from `.kiro/specs/component-library/` (`masthead`, `ornament` and `tickList`, built on `feature/component-library`), the screen printer, Controls, `finishFeed` and `reducedMotion` from `.kiro/specs/browser-printing/`, and the base path, version stamp and 404 page from `.kiro/specs/deploy-workflow/` (package `@tickertape/deploy`, on `spec/deploy-workflow`). It is built after those exist, and after the two apps exist, because the page links to them. If any of them is missing when this spec is built, the builder stops and says which (see Requirement 12).

Conventions used in this document:

- A dot is one pixel of the print head. The hello receipt is made for 58 mm paper, 384 dots wide, with `PROFILE_58MM` from `@tickertape/core` and the `generic-58mm` Web_Device_Profile from `@tickertape/web`.
- All page text follows `.kiro/steering/writing-style.md`: British English, short sentences, no em dashes, no exclamation marks, buttons named for what they do, and never `null`, `undefined` or a blank for a missing fact.
- What the page may claim follows `.kiro/steering/hackathon-rules.md`: the judges test what the page says, so every sentence must be true today.
- The addresses `/tickertape/`, `/tickertape/stories/` and `/tickertape/paper/` come from `siteLink()` and `appLink(app)` in `@tickertape/deploy`. No file in `site/` writes them by hand.

## Glossary

- **Page**: The one HTML page of the site, `site/index.html` and what it loads. Not to be confused with the layout `Page` type in `@tickertape/core`, which this spec calls the Laid_Out_Page.
- **Hello_Document**: The receipt document in `site/src/hello-document.ts`. It is plain data, written in the kit's own parts and pieces, and it is the only source of the hello receipt.
- **Hello_Receipt**: The receipt that comes out of the screen printer on the Page. It is made from the Hello_Document.
- **Code_Block**: The `<pre><code>` element on the Page that shows the text of `site/src/hello-document.ts`.
- **Name_And_Sentence**: The word `Tickertape` as the one `<h1>`, and one sentence under it that says what Tickertape is.
- **App_Cards**: The two cards, one for each app, each with a name, one line and a link.
- **Browser_Line**: The one line that says both apps work with no printer, and which browsers can print over USB.
- **Site_Text**: Every sentence the Page shows, held as data in `site/src/copy.ts`.
- **Built_Page**: The output of `vite build` for `site/`, in a temporary folder. It is what the tests open.
- **Preview**: `vite preview` serving the Built_Page on `127.0.0.1` at the base `/tickertape/`.
- **Laptop_Viewport**: A browser window of 1366 by 768 pixels, and one of 1280 by 720.
- **Link**: Any `href` or `src` value in the Built_Page.
- **Repository_URL**: `https://github.com/tonybatty/tickertape`.

## Requirements

### Requirement 1: The name and the sentence are real text from the first moment

**User Story:** As a judge who looks at the page for one second, I want to read what this is at once, so that I know even if the receipt has not finished.

#### Acceptance Criteria

1. THE SYSTEM SHALL put the Name_And_Sentence in `site/index.html` as HTML text, with one `<h1>` that reads `Tickertape` and one `<p class="lede">` under it, so that they are in the page the server sends, before any script runs.
2. THE SYSTEM SHALL make the sentence say what Tickertape is: a kit that prints from a web page to thermal receipt printers. It SHALL be one sentence, with no exclamation mark.
3. THE SYSTEM SHALL NOT draw the Name_And_Sentence only inside the Hello_Receipt. The Hello_Receipt MAY repeat the name.
4. THE SYSTEM SHALL show the Name_And_Sentence above the App_Cards and above the fold in every Laptop_Viewport.
5. THE SYSTEM SHALL set `lang="en"` on `<html>`, give the Page a `<title>` that starts with `Tickertape`, and use one `<h1>`.

### Requirement 2: Two app cards in view on a laptop

**User Story:** As a judge on a laptop, I want to see both apps and open either, so that I can try the product in one click.

#### Acceptance Criteria

1. THE SYSTEM SHALL show two App_Cards, in this order: the Story dispenser and the Morning Paper.
2. THE SYSTEM SHALL give each App_Card its name, one line that says what the app does, and one link whose text starts with `Open`.
3. THE SYSTEM SHALL make the link of the Story dispenser `appLink("stories")` and the link of the Morning Paper `appLink("paper")`.
4. THE SYSTEM SHALL make both App_Cards fully visible without scrolling in each Laptop_Viewport, while the Hello_Receipt is still feeding and after it has finished.
5. THE SYSTEM SHALL name the Morning Paper's Halloween edition, the Daily Haunt, only if the line is true of the built app, and SHALL NOT mention it otherwise.
6. THE SYSTEM SHALL write each App_Card line for a visitor, as a plain sentence about what the app prints. It SHALL NOT talk to the judges.

### Requirement 3: The kit makes the hello receipt, from a real document, the same way as the apps

**User Story:** As a developer reading the page, I want to know the receipt is the kit's real output, so that I can trust the claim.

#### Acceptance Criteria

1. THE SYSTEM SHALL make the Hello_Receipt from the Hello_Document and from nothing else. The Page SHALL NOT hold a picture, a canvas drawing or a text copy of the receipt that is made any other way.
2. THE SYSTEM SHALL turn the Hello_Document into dots with `expand`, `contextFor`, `componentParts`, `layout` and `render` from `@tickertape/core`, and send them through the Screen_Printer of `@tickertape/web`, using `usePrinting` and the `ScreenPrinter` Control from `@tickertape/web/vue`. These are the calls the apps make.
3. THE SYSTEM SHALL write the Hello_Document in the kit's parts and pieces. It SHALL use the `masthead` piece, and at least one other piece from `COMPONENTS`, and it SHALL pass `expand` and `layout` with no failure.
4. THE SYSTEM SHALL make the Hello_Receipt for 58 mm paper with `PROFILE_58MM` and the `generic-58mm` profile at 384 dots, in the `halloweenSkin`.
5. THE SYSTEM SHALL make the same dots and the same bytes from the same Hello_Document every time.
6. THE SYSTEM SHALL end the Hello_Document with a part that leaves ink in the last 30 dot rows of the receipt, such as an `ornament`, so that a half-fed receipt can be told from a finished one.
7. THE SYSTEM SHALL make the Hello_Receipt say only things that are true: what Tickertape is, and that this receipt was made by the kit from the lines beside it. It SHALL name no printer model and promise no feature that is not built.
8. THE SYSTEM SHALL expand and lay out the Hello_Document with no failure at 384, 512 and 576 dots, even though the Page uses 384.

### Requirement 4: The receipt prints by itself, and quickly

**User Story:** As a visitor, I want to see a receipt come out within a moment of opening the page, so that I do not have to find a button.

#### Acceptance Criteria

1. WHEN the Page loads, THE SYSTEM SHALL start the Hello_Receipt's job at once, with no click, using the `print` of `usePrinting` on mount.
2. THE SYSTEM SHALL make the Hello_Receipt feed out in 2 seconds or less at the Web_Device_Profile's `feedDotsPerSecond`. The Hello_Receipt SHALL be at most 4,000 dot rows tall, and the test SHALL compute the time from the real height and the real speed.
3. THE SYSTEM SHALL show no Print button, no Connect button, no paper picker, no status line and no ruler. The Page uses the `ScreenPrinter` Control only.
4. THE SYSTEM SHALL use the app name `tickertape-site` for `usePrinting`, so that its saved settings never share a key with an app. The Page SHALL save nothing else.
5. IF the Hello_Receipt cannot be drawn, THEN THE SYSTEM SHALL show one plain sentence in its place that says the receipt could not be drawn and tells the visitor to reload the page. The Name_And_Sentence, the App_Cards and every link SHALL stay.

### Requirement 5: A quick feed, a tap to skip it, reduced motion, and the text copy

**User Story:** As a visitor, I want to skip the animation, and I want my device's motion setting respected, so that the page never makes me wait.

#### Acceptance Criteria

1. THE SYSTEM SHALL let one tap or click on the Hello_Receipt finish the feed at once, through the `skip` event of the `ScreenPrinter` Control and `finishFeed` of `usePrinting`. It SHALL add no button and no text for it.
2. WHEN the device's setting is `prefers-reduced-motion: reduce`, THE SYSTEM SHALL show the finished Hello_Receipt with no feed animation, by passing `reducedMotion: browserReducedMotion` from `@tickertape/web/dom` to `usePrinting`.
3. THE SYSTEM SHALL keep the hidden text copy of the Hello_Receipt that the `ScreenPrinter` Control provides, whole and the same, WHEN the feed runs, WHEN a tap finishes it and WHEN reduced motion skips it. The copy SHALL be in the page before the first row of paper shows.
4. THE SYSTEM SHALL keep the canvas Tiles hidden from assistive technology, as the Control does.
5. THE SYSTEM SHALL make a tap that comes after the feed has finished do nothing.

### Requirement 6: The code beside the receipt is the code that made it

**User Story:** As a developer, I want the lines I see to be the lines that ran, so that I am not shown a tidied-up fake.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the Code_Block beside the Hello_Receipt on a wide window, and below it on a narrow one.
2. THE SYSTEM SHALL fill the Code_Block at build time with the exact text of `site/src/hello-document.ts`, read from that file, escaped for HTML. The Page SHALL NOT hold a second copy of the code that is typed by hand.
3. THE SYSTEM SHALL import `site/src/hello-document.ts` by that one path for the Hello_Receipt, so that the text shown and the document run come from one file.
4. THE SYSTEM SHALL keep `site/src/hello-document.ts` to 24 lines or fewer, counting every line, and SHALL put nothing in it but its imports and the Hello_Document, so that the whole file can be shown.
5. THE SYSTEM SHALL make the text content of the Code_Block in the Built_Page equal, character for character, to the text of `site/src/hello-document.ts`, apart from one trailing newline.
6. THE SYSTEM SHALL make the Code_Block part of the HTML the server sends, so it shows with no script.
7. THE SYSTEM SHALL make the Code_Block readable with the keyboard (focusable when it scrolls) and label it with a visible caption that says it is the document that made the receipt.
8. IF `site/src/hello-document.ts` is missing or empty at build time, THEN THE build SHALL fail with a message that names the file, and SHALL NOT write a page with an empty Code_Block.

### Requirement 7: Use the kit from the repository, and claim nothing untrue

**User Story:** As a developer, I want to know how to try the kit today, so that I am not sent to a package that does not exist.

#### Acceptance Criteria

1. THE SYSTEM SHALL show no `pnpm add`, `npm install`, `npm i`, `yarn add` or `npx` line, and SHALL NOT say or imply that the kit is published as a package, on npm or anywhere else.
2. THE SYSTEM SHALL show how to use the kit from the repository, as numbered steps: clone the repository from the Repository_URL, run `pnpm install`, run `pnpm test`, then add a folder to the workspace whose `package.json` depends on `@tickertape/core` and `@tickertape/web` with `workspace:*`.
3. THE SYSTEM SHALL show only commands that exist. Every `pnpm <script>` on the Page SHALL be `install`, or a script in the root `package.json`, and every `pnpm --filter <name> <script>` SHALL name a workspace package that has that script. Every package name on the Page SHALL be the `name` of a package in the workspace.
4. THE SYSTEM SHALL show the steps as text in `<code>` elements, in the HTML the server sends.
5. THE SYSTEM SHALL name no printer model, because the first real print has not happened when this spec is written. It MAY name one only if a record in `records/` says that print worked, and the builder SHALL then quote the record in the commit message.
6. THE SYSTEM SHALL NOT use the words `production`, `stable`, `supports every printer`, `works with any printer` or `published`, in any sentence of the Site_Text.
7. THE SYSTEM SHALL label any number on the Page that was not measured as a sample or an estimate. A number that is measured SHALL come from a test or a record, and the builder SHALL name it in the stage record.

### Requirement 8: Only links that work

**User Story:** As a judge, I want every link to open something, so that nothing on the page looks broken.

#### Acceptance Criteria

1. THE SYSTEM SHALL have only Links of these kinds: an address under `siteBase()` that resolves to a file in the Built_Page; `appLink("stories")` and `appLink("paper")`; and the Repository_URL, or the Repository_URL followed by `/tree/master/` or `/blob/master/` and a path that exists in the working tree of the repository.
2. THE SYSTEM SHALL have no other external Link, no `mailto:`, no `tel:`, no `#` that points to an id that is not on the Page, and no empty `href`.
3. THE SYSTEM SHALL show no Video link, and no text or Link that names a video, YouTube or a demo film, until the owner gives a link. This spec does not add one.
4. THE SYSTEM SHALL resolve `appLink("stories")` and `appLink("paper")` only when the folder `apps/stories` and the folder `apps/brief` each hold an `index.html` and a `build` script. The test SHALL also build each app and require that its build output holds an `index.html`, so that the Page never links to an app that is not built.
5. THE SYSTEM SHALL load nothing from another site. Every `src` and `href` of a stylesheet, script, image or font SHALL be an address under `siteBase()`.
6. THE SYSTEM SHALL set `rel="noopener"` on every Link that opens another site, and SHALL open none of them in a new window unless the visitor asks.
7. THE SYSTEM SHALL write no address by hand. The links to the site and the apps SHALL come from `siteLink()` and `appLink(app)` through the build, and a scan test SHALL fail if a file in `site/` outside its tests holds the string `/tickertape/`.

### Requirement 9: One line about printers and browsers

**User Story:** As a visitor, I want to know whether I need a printer, and whether my browser can print to one, so that I am not surprised.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the Browser_Line, as text in the HTML the server sends, on the Page below the App_Cards or beside them.
2. THE SYSTEM SHALL make the Browser_Line say three things: both apps work with no printer, on a screen printer; Chrome, Edge and Opera, on a computer or an Android phone, can print to a real printer over USB; Safari and Firefox cannot.
3. THE SYSTEM SHALL name each of Chrome, Edge, Opera, Safari and Firefox exactly once in the Browser_Line, and SHALL say `computer` and `Android`.
4. THE SYSTEM SHALL write the Browser_Line as exactly two short sentences, in the writing style of `.kiro/steering/writing-style.md`: the first says both apps work with no printer, the second names Chrome, Edge and Opera before the word `but`, and Safari and Firefox after it.
5. THE SYSTEM SHALL write the Browser_Line itself. It SHALL NOT take the `browserNote` of `@tickertape/web`, which names only Chrome and Edge.

### Requirement 10: A real browser tests the built page

**User Story:** As the owner, I want the page tested as a visitor sees it, so that a test passing means the page works.

#### Acceptance Criteria

1. THE SYSTEM SHALL add `playwright` to `site/package.json` as a dev dependency, by that name, and SHALL use its Chromium in headless mode.
2. THE SYSTEM SHALL provide a test in `site/test/` that builds the site into a temporary folder with Vite, serves it with `vite preview` on `127.0.0.1` at the base from `siteBase()`, opens it in headless Chromium, and closes the browser and the server at the end, pass or fail. It SHALL need no network and SHALL use a free port that the system chooses.
3. THE SYSTEM SHALL run this test inside `pnpm test`, so that one command checks everything.
4. IF Chromium for Playwright is not installed, THEN THE test SHALL fail, and SHALL NOT skip, with a message that says in plain words that the browser is missing and gives the one command that fixes it: `pnpm --filter @tickertape/site exec playwright install chromium`, then run `pnpm test` again. It SHALL NOT show Playwright's raw error as the message.
5. THE test SHALL hold the clock of the page still, so that the feed cannot move on its own. With the clock held, it SHALL find the Name_And_Sentence as text before the Hello_Receipt has finished, find that the Hello_Receipt has not finished, click once on the paper, and then find the finished Hello_Receipt on the screen printer. "Finished" means the dots on the canvas Tiles equal the dots of the Hello_Receipt made in Node from the same Hello_Document.
6. THE test SHALL also open the Built_Page with scripts turned off and find the Name_And_Sentence, the App_Cards, the Browser_Line and the Code_Block.
7. THE test SHALL open the Built_Page with reduced motion set to `reduce` and the clock held, and find the finished Hello_Receipt with no click.
8. THE test SHALL check, in each Laptop_Viewport, that both App_Cards are fully inside the window with no scrolling, with the clock held and again after the click.
9. THE test SHALL check that the hidden text copy holds every non-blank line of the Laid_Out_Page's `plainText`, in order, before the feed finishes, after the tap and with reduced motion.
10. THE SYSTEM SHALL add a step that installs Chromium before `pnpm test`, to `.github/workflows/ci.yml`, and the same step to the `check` job of `.github/workflows/publish.yml` if that file exists. The builder SHALL NOT run, trigger or start either workflow.

### Requirement 11: The page is built as the other pages are

**User Story:** As Tony, I want the site to go through the same publish as the apps, so that nothing about it is special.

#### Acceptance Criteria

1. THE SYSTEM SHALL give `site/package.json` a `build` script that writes `site/dist/`, as `.kiro/specs/deploy-workflow/` Requirement 3.1 asks, plus `dev` and `preview` scripts.
2. THE SYSTEM SHALL read its Vite `base` and `define` from `viteSettings("site", version)` of `@tickertape/deploy`, and its version from `readBuildVersion`, so that the base and the version are not written in `site/`.
3. THE SYSTEM SHALL link to both apps with `appLink`, and SHALL carry no link back to itself that is not `siteLink()`. Each app links back to the site on its own (`.kiro/specs/deploy-workflow/` Requirement 6.2).
4. THE SYSTEM SHALL show the Version_Text in a visible element with the attribute `data-build-version`, in the footer, using the `%BUILD_VERSION%` token and `stampPage` from `@tickertape/deploy`. In the Built_Page no token SHALL remain.
5. THE SYSTEM SHALL register no service worker and write no manifest. No file in `site/src/` SHALL use `serviceWorker`.
6. THE SYSTEM SHALL fetch nothing when it runs. No file in `site/src/` SHALL call `fetch`, use `XMLHttpRequest` or `WebSocket`, or import from a CDN.
7. THE SYSTEM SHALL write no `404.html`. `@tickertape/deploy` makes it.
8. THE SYSTEM SHALL import the kit by package name (`@tickertape/core`, `@tickertape/web`, `@tickertape/web/vue`, `@tickertape/web/dom`, `@tickertape/deploy`), and never by a path into a kit folder, as `.kiro/steering/structure.md` says.
9. THE SYSTEM SHALL add no dependency except `playwright` as a dev dependency, and the workspace packages `@tickertape/core`, `@tickertape/web` and `@tickertape/deploy`, plus `vue` and `vite`, which the apps use too.

### Requirement 12: Missing parts stop the build

**User Story:** As Tony, I want the build to stop and say what is missing, so that I never ship a page that links to nothing.

#### Acceptance Criteria

1. WHEN task 1 starts, THE builder SHALL check that these exist in the working tree, and SHALL stop and report which is missing, naming it, without writing a stand-in: `kit/core/src/components/index.ts` with `COMPONENTS` that lists `masthead`, `ornament` and `tickList`; `kit/web/src/vue/index.ts` with `ScreenPrinter` and `usePrinting`; `kit/web/src/dom/index.ts` with `browserReducedMotion`; `kit/deploy/src/index.ts` with `viteSettings`, `siteLink`, `appLink`, `readBuildVersion`, `formatVersion` and `stampPage`; `apps/stories/index.html` and `apps/brief/index.html`; a `build` script in `apps/stories/package.json` and `apps/brief/package.json`; and `apps/brief/src/receipt/sections.ts`.
2. THE SYSTEM SHALL NOT edit the specs, the kit, the apps or `@tickertape/deploy` to make the site work. IF a name differs from this spec, THEN THE builder SHALL use the real name, say so in the stage record, and stop if the difference changes what the site can do.
3. THE SYSTEM SHALL change no file outside `site/`, the root `package.json` (one script, if any), `pnpm-lock.yaml`, `.github/workflows/ci.yml`, `.github/workflows/publish.yml` (the one install step of Requirement 10.10) and `records/`.

### Requirement 13: Accessibility and look

**User Story:** As a visitor with a screen reader or a phone, I want the page to work for me, so that the pitch reaches everyone.

#### Acceptance Criteria

1. THE SYSTEM SHALL use landmarks (`<header>`, `<main>`, `<footer>`) and put the App_Cards in a list.
2. THE SYSTEM SHALL give each Link text that says where it goes. It SHALL NOT use `click here` or a bare address as link text, apart from the repository clone line, which is code.
3. THE SYSTEM SHALL keep the text of the Name_And_Sentence, the App_Cards and the Browser_Line at a contrast ratio of 4.5 to 1 or better against its background. A test SHALL compute it from the colours in `site/src/style.css`, which the page keeps as custom properties.
4. THE SYSTEM SHALL work with the window 320 pixels wide and larger, with no sideways scrolling of the page. The Code_Block MAY scroll sideways inside itself.
5. THE SYSTEM SHALL show the Halloween look around the Hello_Receipt, as the apps do. On a laptop the receipt sits at a sensible width beside the text, and SHALL NOT look like a phone screen lost on an empty page.
6. THE SYSTEM SHALL make the visible text follow `.kiro/steering/writing-style.md`, and a test SHALL check the Site_Text for em dashes, exclamation marks and the words `null` and `undefined`.

### Requirement 14: Offline, repeatable, recorded

**User Story:** As someone who runs the tests on any machine, I want the same result every time, so that a pass means something.

#### Acceptance Criteria

1. THE SYSTEM SHALL run every test with no network. The browser test SHALL reach only `127.0.0.1`.
2. THE SYSTEM SHALL give the same Built_Page, apart from the Version_Text, for the same source.
3. THE SYSTEM SHALL finish with a stage record at `records/<date>-site.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, a task and commit table, what the tests caught, what surprised us, anything cut and why. It SHALL say whether the browser test ran in CI.
4. THE record SHALL say that the page was tested with Chromium only, not Safari or Firefox, and that the live page is not checked until Tony publishes.
5. THE record SHALL list what Tony does: make the repository public, turn Pages on, set `origin` in `kit/deploy/site.config.json`, press "Run workflow", then open the live page and check each link and the Version_Text.

## Roadmap answers and the requirements that cover them

| Roadmap answer (stage 9, 1 December) | Requirement |
| --- | --- |
| The page opens with the same screen printer as the apps, which feeds out a short receipt saying what Tickertape is | 3.1, 3.2, 3.4, 4.1 |
| The name and the one sentence are real text at the top from the first moment, not only inside the receipt | 1.1, 1.2, 1.3, 1.4, 10.5, 10.6 |
| The two app cards are visible without scrolling on a laptop | 2.1, 2.4, 10.8 |
| The hello receipt is made by the kit, from a real receipt document, with the same render as the apps | 3.1, 3.2, 3.3, 3.5, 3.8 |
| The few lines of that document are shown beside or below the receipt | 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.8 |
| Claim nothing that is not true | 3.7, 7.5, 7.6, 7.7 |
| No `pnpm add` line, show how to use the kit from the repository | 7.1, 7.2, 7.3, 7.4 |
| Show only links that work | 8.1, 8.2, 8.4, 8.5, 8.7 |
| No Video link until Tony gives one | 8.3 |
| The feed is quick | 4.2 |
| A tap skips the feed | 5.1, 5.5, 10.5 |
| Reduced motion skips the feed | 5.2, 10.7 |
| The hidden text copy for screen readers stays | 5.3, 5.4, 10.9 |
| One line: both apps work with no printer, and which browsers print over USB (desktop and Android Chrome, Edge and Opera; not Safari or Firefox) | 9.1, 9.2, 9.3, 9.4, 9.5 |
| Stage 6: links to both apps | 2.3, 11.3 |
| Stage 6: the build version on every page | 11.4 |
| Stage 6: no browser-only routes, the site registers no service worker | 11.5, 11.7 |
| Required by the night brief: a real-browser test, with `playwright`, in `pnpm test`, with a clear message if the browser is missing | 10.1 to 10.4, 10.10 |
| Required by the night brief: the document shown is the document that makes the receipt, and a test proves it | 6.2, 6.3, 6.5, 10.5 |
| Required by the night brief: a link test | 8.1, 8.2, 8.5 |
