# Requirements Document

## Introduction

The Story dispenser is the first app built on the kit. A visitor opens one page, taps one of three buttons, and a short story feeds out of a printer slot on the screen as a receipt. There is no printer, login or setup. A visitor who does own a printer can connect it and print the same receipt on paper.

The app lives in `apps/stories` (`@tickertape/app-stories`). It is a Vue 3 and Vite app, served at `/tickertape/stories/`. It adds almost no new machinery. The story texts come from `@tickertape/story-library`. The receipt is laid out and rendered by `@tickertape/core`, and fed out by the screen printer and the Controls of `@tickertape/web`. The addresses, build version, offline worker and manifest come from `@tickertape/deploy`. What is new here is the choosing of a story, the page around the paper, and the receipt's design.

- **Three buttons.** One for each shelf: 1, 3 and 5 minutes. One tap prints one story.
- **A Dark tales switch.** On by default. On shows ghost stories first, then dark tales. The app remembers the choice.
- **No dead buttons.** A shelf with no dark tale still answers. It says so and offers two one-tap choices.
- **No repeats.** A shelf prints every story on it once before any story comes round again. The app remembers this between visits.
- **The machine.** One column. The receipt comes out of a slot. The slot and the buttons stay fixed at the bottom of the screen while the visitor reads.
- **Reading comes first.** When the feed ends, the receipt tears off and settles with the top of the story in view.

Conventions used in this document:

- A shelf is 1, 3 or 5, as in `@tickertape/story-library`. Its minutes are `SHELF_MINUTES[shelf]`.
- A Story is the type `Story` of `@tickertape/story-library`. Its `mark` field (`ghost`, `dark` or `neither`) is the library's decision, and the app never decides it.
- All screen text follows `.kiro/steering/writing-style.md`: British English, short sentences, no em dashes, no exclamation marks, buttons named for what they do, errors that say what happened and then give numbered steps, no raw error text, and never `null`, `undefined` or a blank for a missing fact.
- Names fixed by other specs, used here and not redefined: `loadStories({ release })` and `pnpm stories:check --release` (story-library); `createScreenPrinter`, `usePrinting`, the ten Controls, `finishFeed`, `tearOff`, `reducedMotion` and `browserReducedMotion` (browser-printing); `COMPONENTS`, `componentParts`, `contextFor`, `everydaySkin` and the pieces `masthead`, `dropCap`, `ornament` and `stub` (component-library); `viteSettings`, `readBuildVersion`, `stampPage`, `storiesForBuild`, `settingsKey`, `cacheName`, `emitWorker`, `registerWorker`, `manifestFor`, `siteLink`, `appBase`, `withBase` and `isReleaseBuild` (deploy-workflow); `storyLibraryRelease` from `@tickertape/story-library/release-plugin` (story-library).
- Fake-device and fake-storage tests prove the code. They do not prove a real printer. That is stage 7 of the roadmap.

## Glossary

- **Dispenser**: The app in `apps/stories`.
- **Machine**: The one-column page. A header, the Paper_Area and a fixed Dock. The page scrolls as a normal page.
- **Paper_Area**: The part of the Machine between the header and the Dock. It sits in the normal flow of the page and scrolls with it. It holds the notice, if any, and the screen printer.
- **Dock**: The part fixed to the bottom of the screen. It holds the Slot, the Dark_Switch and the three Shelf_Buttons.
- **Slot**: The printer slot drawn at the top edge of the Dock. It is decoration and is hidden from screen readers.
- **Shelf_Button**: One of the three buttons. It is labelled with its minutes and asks for a story from that shelf.
- **Dark_Switch**: The switch that limits stories to ghost stories and dark tales. Its saved value is `darkTales`.
- **Pool**: The stories on a shelf that the current switch allows. With `darkTales` true it is the ghost stories and dark tales of that shelf, and a Round prints its ghost stories before its dark tales. With it false it is every story of that shelf.
- **Memory**: The record, for each shelf, of the story ids printed in the current round and the id printed last.
- **Round**: The run of prints in which no story of a Pool comes round twice. It ends when every story of the Pool has been printed.
- **Offer**: What a Shelf_Button gives when its Pool is empty: a plain notice and the Choices.
- **Choice**: One tap on an Offer. It names a shelf and whether to keep the dark limit.
- **Receipt**: The ReceiptDocument built for one Story. It is built in `apps/stories/src/receipt/`.
- **Reading_Text**: The text items of a laid-out Page in reading order (by `y`, then by `x`), joined, with spaces, line breaks and the invisible characters of `kit/core/src/layout/chars.ts` removed, and ASCII letters set to lower case. It is the same rule as in the component-library spec.
- **Local_Build**: A build made with `TICKERTAPE_RELEASE` not set to `1`. It holds reviewed and awaiting-review stories.
- **Release_Build**: A build made with `TICKERTAPE_RELEASE` set to `1`. It holds reviewed stories only.
- **Feed**: The few seconds in which the screen printer draws the receipt row by row.

## Requirements

### Requirement 1: The package, the address and the build

**User Story:** As Tony, I want the app to build from one command and sit at the one address the deploy workflow expects, so that the live link works and nothing else needs wiring.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide the workspace package `@tickertape/app-stories` in `apps/stories/`, written in TypeScript, with Vue 3 and Vite. It SHALL depend on `@tickertape/core`, `@tickertape/web`, `@tickertape/story-library` and `@tickertape/deploy` by package name, and on no kit file by path (`.kiro/steering/structure.md`).
2. THE SYSTEM SHALL provide the scripts `dev`, `build`, `preview` and `test` in `apps/stories/package.json`. `pnpm --filter ./apps/stories build` SHALL write the app to `apps/stories/dist/`. This is the command the deploy workflow runs.
3. THE SYSTEM SHALL take the Vite `base` and the `define` values from `viteSettings("stories", version)`. THE SYSTEM SHALL NOT write the address `/tickertape/` or `/tickertape/stories/` as a string anywhere in `apps/stories`. The preview server SHALL serve the same base, so a local build and the live build use the same addresses.
4. THE SYSTEM SHALL build a single `index.html` at the app's base, so that a refresh and a pasted link work on GitHub Pages. The app SHALL have no route that exists only in the browser.
5. THE SYSTEM SHALL choose the stories at build time with `storiesForBuild(env, loadStories)`, and SHALL put exactly those stories into the bundle. A Release_Build SHALL NOT contain the text of any story that is not reviewed, in any file of `dist/`.
6. THE SYSTEM SHALL fetch nothing when it runs: no story, font, script, style or image from the network or from a CDN. Every asset is bundled. A test SHALL scan the built `index.html` and the built scripts for a `src`, `href` or `url(` that points to another site.
7. THE SYSTEM SHALL use render functions and no `.vue` single-file components, as the Controls of `@tickertape/web/vue` do, so that `pnpm typecheck` covers every file and no Vue compiler plugin is needed.
8. THE SYSTEM SHALL work out each story's word count at build time, in the Vite plugin, with `countWords`, and put it in the virtual module as the field `words` of each story. The browser bundle SHALL NOT import `countWords` or any other runtime code of `@tickertape/story-library`. The app SHALL import types from it with `import type` only. The stub code `{words} words` and every other place that shows a count read `words`.
9. THE SYSTEM SHALL list the `storyLibraryRelease` plugin of `@tickertape/story-library/release-plugin` in the plugins of the Vite configuration, set to release exactly when `isReleaseBuild(env)` is true, and a test SHALL check that the configuration lists it (story-library Requirement 18.6). The virtual module is the first guard: the stories are chosen in Node, so the library's story files are not in the browser bundle. The plugin is the second guard: it empties the text of any story file that a later change brings into the bundle without being chosen, so that this app can never ship unreviewed text by an import.

### Requirement 2: Three shelf buttons

**User Story:** As a visitor with a spare few minutes, I want to tap how long I have and get a story, so that I never have to browse.

#### Acceptance Criteria

1. THE SYSTEM SHALL show three Shelf_Buttons, one for each of the shelves 1, 3 and 5, in that order, labelled `Print a 1 minute story`, `Print a 3 minute story` and `Print a 5 minute story`.
2. WHEN a visitor taps a Shelf_Button, THE SYSTEM SHALL choose a story with `chooseStory` (Requirement 5), build its Receipt (Requirement 6), and print it on the screen printer. One tap SHALL be enough.
3. THE SYSTEM SHALL keep the Shelf_Buttons enabled in every state. A Shelf_Button SHALL always give an answer: a receipt, an Offer or a plain notice (Requirement 4).
4. WHEN a visitor taps a Shelf_Button while a Feed is running, THE SYSTEM SHALL finish that Feed at once with `finishFeed`, and print the story for the tapped shelf as soon as the first job ends. A second tap during the same Feed SHALL replace the first, so only the last tapped shelf prints.
5. THE SYSTEM SHALL print the first story with no sign-in, no printer, no permission prompt and no setting changed.
6. WHEN the build is a Local_Build and the story's `status` is `awaiting-review`, THE SYSTEM SHALL print the line `Awaiting review. This story is not in the published build.` on the Receipt, under the byline. A story with `status` `reviewed` SHALL print no such line.

### Requirement 3: The Dark tales switch

**User Story:** As a visitor who came for dark tales, I want the switch on from the start, so that the first tap gives me one.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the Dark_Switch in the Dock, labelled `Dark tales`, as a button with `role="switch"` and `aria-checked` set to the current value.
2. THE SYSTEM SHALL have the Dark_Switch on at the first visit, when nothing has been saved, and when saved settings cannot be read.
3. WHILE the Dark_Switch is on, THE SYSTEM SHALL print only stories whose `mark` field is `ghost` or `dark`, and SHALL print the ghost stories of the Pool before its dark tales (Requirement 5.2), except when the visitor takes a Choice that says otherwise (Requirement 4.3).
4. WHILE the Dark_Switch is off, THE SYSTEM SHALL print any story of the shelf.
5. WHEN the visitor changes the Dark_Switch, THE SYSTEM SHALL save the value at once under the key of Requirement 11.1, and SHALL load it at the next visit.
6. THE SYSTEM SHALL read `mark` from the story library and SHALL NOT decide, guess or override which stories are ghost stories or dark tales.
7. THE SYSTEM SHALL show one plain line under the switch that says what it does now: `On: ghost stories first, then dark tales.` or `Off: any story can come out.`

### Requirement 4: No dead buttons

**User Story:** As a visitor on the 1 minute shelf with the Dark tales switch on, I want a tap to tell me what is going on and let me carry on in one more tap, so that the button never looks broken.

#### Acceptance Criteria

1. WHEN the Pool of the tapped shelf is empty, THE SYSTEM SHALL print no receipt and SHALL show an Offer in the Paper_Area.
2. WHEN the Dark_Switch is on and the shelf has stories but none is a ghost story or a dark tale, THE SYSTEM SHALL title the Offer `There is no dark tale that short.`
3. THE SYSTEM SHALL offer, in this order and as separate buttons, up to two Choices: (a) `Print a dark tale from the {minutes} minute shelf`, for the nearest other shelf that has a ghost story or a dark tale; and (b) `Print any {minutes} minute story`, for any story from the tapped shelf, dark or not. Choice (a) SHALL keep the dark limit. Choice (b) SHALL drop it for that one print and SHALL NOT change the Dark_Switch.
4. THE SYSTEM SHALL work out the nearest shelf as the one whose minutes are closest to the tapped shelf. WHEN two shelves are equally near, THE SYSTEM SHALL take the shorter.
5. WHEN a visitor taps a Choice, THE SYSTEM SHALL print one story at once, with one tap, and SHALL remove the Offer.
6. WHEN the tapped shelf has no story at all, THE SYSTEM SHALL title the Offer `This shelf has no stories in this build.` and offer one Choice: any story from the nearest shelf that has one. WHEN the whole build has no story, THE SYSTEM SHALL say `This build has no stories yet.` and offer no Choice.
7. FOR every build that holds at least one story, every Offer SHALL hold at least one Choice, and every Choice SHALL lead to a printed story. This is the reason no button is dead.
8. THE SYSTEM SHALL remove an Offer when a story prints, when the Dark_Switch changes or when a Shelf_Button is tapped, and SHALL show at most one Offer at a time.
9. WHEN a shelf of the build has stories and none is a ghost story or a dark tale (for example, a release build where Tony has reviewed only neither stories of that shelf), THE SYSTEM SHALL answer a tap on it with the Dark_Switch on by an Offer whose first Choice is the nearest shelf that has a dark tale and whose second is any story from the tapped shelf. In the Local_Build of the dark-tales library every shelf has dark tales, so a test of the real data SHALL find no Offer, and its name SHALL state that premise.

### Requirement 5: Choosing a story and not repeating

**User Story:** As a visitor who taps the same shelf again and again, I want a new story each time until I have seen them all, so that the dispenser feels like it has plenty.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide the pure function `chooseStory` in `apps/stories/src/choose.ts`. It SHALL take the stories, the shelf, `darkTales`, the Memory and a `random` function, and SHALL return either a story with the new Memory, or an Offer.
2. THE SYSTEM SHALL pick from the Pool, from the stories that the Memory does not list as printed in the current Round. WHEN the Dark_Switch is on and the unprinted stories of the Pool include ghost stories, THE SYSTEM SHALL pick among those ghost stories only, and only when none is left SHALL it pick among the unprinted dark tales. So a Round prints the ghost stories before the dark tales. WHEN every story of the Pool is listed, THE SYSTEM SHALL start a new Round by forgetting the Pool's ids from that shelf's Memory, and SHALL pick from the whole Pool.
3. WHEN the Pool holds more than one story and a new Round starts, THE SYSTEM SHALL NOT pick the story printed last. A visitor never gets the same story twice in a row unless the Pool holds one story.
4. WHILE the Dark_Switch and the build stay as they are, a shelf SHALL print no story twice until it has printed every story in its Pool. After `k` prints from a Pool of `k` stories, every story of the Pool SHALL have printed exactly once.
5. THE SYSTEM SHALL change only the Memory of the tapped shelf, and SHALL keep the ids of that shelf's stories outside the Pool, so that switching between the Dark tales switch on and off does not make a printed story look new.
6. THE SYSTEM SHALL take `random` as an argument, a function that returns a number from 0 up to but not including 1. The code in `apps/stories/src/` SHALL call `Math.random` in one place only, `main.ts`. The same stories, shelf, switch, Memory and `random` SHALL give the same result.
7. THE SYSTEM SHALL NOT change its inputs. It SHALL return a new Memory.
8. THE SYSTEM SHALL save the Memory after each print and load it at the next visit (Requirement 11.2). A story that is no longer in the build, because a newer build dropped or swapped it, SHALL be dropped from the loaded Memory, and the Memory SHALL never hold an id of another shelf.

### Requirement 6: The receipt

**User Story:** As a visitor, I want the story to come out looking like a small printed paper, with the story first and nothing cut, so that it feels made and reads well.

#### Acceptance Criteria

1. THE SYSTEM SHALL build the Receipt in `apps/stories/src/receipt/`, from the pieces of `@tickertape/core`, with `componentParts(everydaySkin)`, `contextFor` and `expand`. It SHALL use the `masthead`, `dropCap`, `ornament` and `stub` pieces, and the standard parts `textLine` and `blankLine`.
2. THE SYSTEM SHALL lay the Receipt out in this order: a `masthead` titled `Tickertape` with the tagline `A {minutes} minute story`; the story title in bold; the byline `by {author}`; the line `Translated by {translator}` when the story has a translator; the awaiting-review line when Requirement 2.6 says so; a short `ornament`; a blank line; the story; a blank line; a full `ornament`; the credit line `{editionYear} edition. Public domain.`; and a `stub` with the title `Story ticket`, the code `{words} words` and the note `{Ghost story, Dark tale or Story}, {minutes} min`. A `cut` part SHALL end the document.
3. THE SYSTEM SHALL set the first paragraph of the story with the `dropCap` piece, and every later paragraph as `textLine` parts with a `blankLine` between paragraphs. The paragraphs are the story's `text` split at `\n\n`.
4. THE SYSTEM SHALL NOT trim, edit, reorder or drop any word of a story. The Reading_Text of the laid-out Page SHALL contain the Reading_Text of the story's `text`, whole and in order, on 58 mm and 80 mm paper and at the three test widths 384, 512 and 576 dots.
5. THE SYSTEM SHALL set no length budget. A test SHALL show that the layout report of every story in `loadStories({ release: false })`, at 58 mm and 80 mm, holds no note of the kinds `truncated`, `part-removed`, `budget-exceeded`, `unsupported-character` or `column-dropped`.
6. WHEN the first paragraph is longer than the `text` limit of the `dropCap` piece (600 characters), THE SYSTEM SHALL give the piece the longest start of the paragraph that ends at a sentence end, or else at a word end, within the limit, and SHALL set the rest of that paragraph as a `textLine` straight after it with no blank line. Joining the two with one space SHALL give back the paragraph, and no word SHALL change.
7. WHEN the story begins with a quotation mark or other punctuation, THE SYSTEM SHALL rely on the piece to keep it in front of the cap and to set a letter, never a quotation mark.
8. THE SYSTEM SHALL keep every text option of a piece inside that piece's limit. The masthead title, the tagline, and the stub title, code and note are fixed forms with at most 40, 60, 24, 24 and 30 characters, and a test SHALL check the longest each can be (a 1,250 word story, `Ghost story, 5 min`, `Dark tale, 5 min` or `Story, 5 min`). The story title, author and translator are `textLine` parts, which wrap, so no limit applies to them.
9. THE SYSTEM SHALL use the everyday skin for every Receipt. The Halloween look belongs to the page around the paper (Requirement 10).
10. THE SYSTEM SHALL give the same Bitmap for the same story and profile, on every run.
11. THE SYSTEM SHALL return a failure, never throw, when `expand` or `contextFor` refuses the document. The page SHALL then show the failure notice of Requirement 12.4 and stay usable.

### Requirement 7: The machine

**User Story:** As a visitor, I want the page to feel like one small machine, with the paper coming out of a slot above the buttons, so that I understand it at a glance.

#### Acceptance Criteria

1. THE SYSTEM SHALL lay the Machine out in one column: the header, then the Paper_Area, then the Dock.
2. THE SYSTEM SHALL fix the Dock to the bottom of the screen, so that the Slot, the Dark_Switch and the three Shelf_Buttons stay in view while the visitor scrolls the paper, on a phone and on a laptop.
3. THE SYSTEM SHALL keep the whole of the receipt reachable: the page SHALL have enough space at its end (at least the height of the Dock and a gap) that the last row of the paper can be scrolled above the Dock and is not hidden by it.
4. WHILE a Feed runs, THE SYSTEM SHALL keep the newest rows of the paper just above the Slot, by scrolling the page to its end as rows are drawn, so the paper looks as if it comes out of it.
5. THE SYSTEM SHALL put the screen printer (the `ScreenPrinter` Control), the hidden text copy and the status line in the Paper_Area, and the notice or Offer above the paper. THE SYSTEM SHALL wrap the `ScreenPrinter` Control in an element of its own with `data-testid="receipt"` (Requirement 15.4).
6. THE SYSTEM SHALL show the receipt's own look on the screen printer: the page SHALL add no frame, shadow or background inside the paper that is not in the rendered dots.
7. THE SYSTEM SHALL show the empty Machine usefully before the first tap: a short line `Pick how long you have. A story comes out of the slot.` and the Dock.
8. THE SYSTEM SHALL NOT make the Paper_Area, the receipt or any other part of the Machine a scroll box of its own: no fixed height or `max-height` together with an `overflow` of `auto`, `scroll` or `hidden`. The visitor reads down by scrolling the page as normal. A browser test SHALL check the computed style of the Machine and the Paper_Area and that the receipt's height is not cut.

### Requirement 8: Reading comes first

**User Story:** As a visitor who wants to read, I want the paper to end up with the start of the story in front of me, so that I never hunt for where it begins.

#### Acceptance Criteria

1. WHEN a Feed ends and the job is done, THE SYSTEM SHALL tear the receipt off with `tearOff`.
2. WHEN the receipt is torn off, THE SYSTEM SHALL scroll the page so that the top of the receipt is in view, a small gap below the top of the screen. The visitor reads down by scrolling the page as normal.
3. WHEN the device asks for reduced motion, THE SYSTEM SHALL move the page to the top of the receipt at once, with no smooth scrolling. Otherwise it SHALL scroll smoothly.
4. THE SYSTEM SHALL NOT scroll the page again after that, unless the visitor prints another story.
5. WHEN a job fails, THE SYSTEM SHALL NOT tear off or scroll, and SHALL show the failure (Requirement 12.4). The paper that did print stays where it is.
6. THE SYSTEM SHALL work out where to scroll with one pure function, `settleTop`, that takes the top of the receipt on the screen (from `getBoundingClientRect`), the page's current scroll and a gap, and returns the scroll value. A test SHALL check it.

### Requirement 9: A quick feed that can be skipped

**User Story:** As an impatient visitor, I want to tap the paper and have the story at once, and as someone who dislikes motion, I want no animation.

#### Acceptance Criteria

1. THE SYSTEM SHALL use the screen printer's own default speed of `feedDotsPerSecond` 2400, so that the longest story feeds in 4 seconds or less (browser-printing, Requirement 20.1). THE SYSTEM SHALL NOT slow the feed.
2. WHEN the visitor taps or clicks the paper while it feeds, THE SYSTEM SHALL call `finishFeed` through the `skip` event of the `ScreenPrinter` Control and `usePrinting`, so that the whole receipt shows at once.
3. THE SYSTEM SHALL give `reducedMotion: browserReducedMotion` from `@tickertape/web/dom` to `usePrinting`. WHEN the device asks for reduced motion, THE SYSTEM SHALL show the receipt with no animation.
4. THE SYSTEM SHALL add no extra button and no extra text for the skip. The tap on the paper is for a pointer. A keyboard or screen-reader visitor has the text copy from the first moment (Requirement 10), and the Shelf_Buttons.
5. THE SYSTEM SHALL turn off every CSS transition and animation of the page under `@media (prefers-reduced-motion: reduce)`.

### Requirement 10: The page: laptop, phone and the Halloween look

**User Story:** As a judge on a laptop, I want the machine to sit in the middle of a dark Halloween page, not float on a phone-shaped strip lost in white.

#### Acceptance Criteria

1. THE SYSTEM SHALL give the Machine a width of 100 percent of the screen up to 640 px, and of 44 rem from 640 px up, and centre it (changed from 30 rem in the design pass, so that a laptop does not show a phone column on an empty page, as Tony's Stage 5 answer asks). On a screen wider than 44 rem, the margins left and right of the Machine SHALL be equal to within 2 pixels.
2. THE SYSTEM SHALL fill the whole page behind the Machine with the Halloween look: a dark background and warm accent colours, in plain CSS, with no image fetched from the network. The look SHALL cover the page from edge to edge, with no white or empty bands.
3. THE SYSTEM SHALL keep the Dock the same width as the Machine and centred with it, so that on a laptop the buttons sit under the paper and not at the screen's edges.
4. THE SYSTEM SHALL keep a contrast ratio of at least 4.5 to 1 for every pair of text colour and background colour that the page uses, worked out from the palette in `apps/stories/src/theme.ts`. A test SHALL check every pair.
5. THE SYSTEM SHALL show the page title `Story dispenser` and the one line `Pick how long you have. A story comes out of the slot.` as real text in `index.html`, so a visitor sees what this is before any script runs.
6. THE SYSTEM SHALL work from a width of 320 CSS pixels up, with no sideways scroll, and every button SHALL be at least 44 by 44 CSS pixels.
7. THE SYSTEM SHALL give every control a visible focus ring, a name a screen reader can read, and a label that names what it does.

### Requirement 11: Settings under the app's own name

**User Story:** As someone who also uses the Morning Paper, I want each app to keep only its own settings, so that neither app loses or reads the other's.

#### Acceptance Criteria

1. THE SYSTEM SHALL save the Dark_Switch under the key `settingsKey("stories", "settings")` as the JSON `{"darkTales":true}` or `{"darkTales":false}`.
2. THE SYSTEM SHALL save the Memory under the key `settingsKey("stories", "seen")`, as JSON of the form `{"version":1,"shelves":{"1":{"seen":["id"],"last":"id"},"3":{...},"5":{...}}}` with `last` null when nothing printed.
3. THE SYSTEM SHALL write no other key itself, and every key in `localStorage` after a visit SHALL start with `stories`. The device choice that the `PaperPicker` Control saves is kept by `@tickertape/web` under `<appName>:device`, which is `stories:device` for this app. A browser test SHALL print a story, change the paper, list every `localStorage` key and check that each starts with `stories` (Requirement 17.5). This relies on a kit change that the orchestrator makes after the browser-printing build merges, so that the device key is `<appName>:device` and no longer starts with `tickertape:`. This spec does not make that change.
4. THE SYSTEM SHALL treat everything it reads from storage as untrusted. WHEN a value is missing, is not valid JSON, has the wrong shape or the wrong version, holds a non-boolean `darkTales`, or holds ids that are not strings, THE SYSTEM SHALL use the default (Dark_Switch on, empty Memory) for that value, and SHALL NOT throw.
5. WHEN storage is not available or a save throws, THE SYSTEM SHALL carry on with the values in memory and SHALL NOT show an error. The app works for the visit, and forgets at the end of it.
6. THE SYSTEM SHALL use the browser's `localStorage` only through `browserStorage()` of `@tickertape/web/dom`, and only in `apps/stories/src/settings.ts` and `main.ts`.

### Requirement 12: Printing to a real printer, and failing well

**User Story:** As a visitor with a thermal printer in Chrome, I want to connect it and print the story I am reading, and as anyone else, I want a clear message when something fails.

#### Acceptance Criteria

1. THE SYSTEM SHALL use these Controls from `@tickertape/web/vue`: `ScreenPrinter`, `PrinterStatus`, `ErrorNotice`, `BrowserNote`, `PrinterConnect` and `PaperPicker`. It SHALL NOT use `PrintButton`, because the three Shelf_Buttons print.
2. THE SYSTEM SHALL show `PrinterConnect` only after a receipt has appeared and only in a browser that can print, as the Control does. THE SYSTEM SHALL show `BrowserNote` in a browser that cannot print, so a visitor in Safari or Firefox learns why there is no printer button, and still gets every story on the screen.
3. THE SYSTEM SHALL start with the 58 mm profile (`GENERIC_58MM`), and SHALL let the visitor change the paper and the print width with `PaperPicker`, inside a `details` element titled `Printer settings`.
4. WHEN a job fails, THE SYSTEM SHALL show the `ErrorNotice` text of `@tickertape/web`: what happened, then numbered steps, and never raw error text.
5. THE SYSTEM SHALL change the status lines of the `PrinterStatus` Control with `mergeText` to `Pick a shelf to print a story.` (idle) and `Your story is ready to read.` (done), and keep the rest.
6. WHEN a printer is connected, THE SYSTEM SHALL send the Receipt to it as the next print, built for the profile in use. Each Shelf_Button tap SHALL build a new Receipt for the current profile, so a change of paper size takes effect at the next tap.

### Requirement 13: Build version and the way home

**User Story:** As Tony, I want to see which build is live at a glance, and as a visitor, I want a way back to the site.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the build version in the page, in `index.html`, as `<p class="build-version" data-build-version>%BUILD_VERSION%</p>`, stamped at build time with `stampPage`. The text SHALL read like `Build 3f9a2c1, 3 December 2026`.
2. THE SYSTEM SHALL read the version at build time with `readBuildVersion(env, now)`, and the built page SHALL hold no `%BUILD_VERSION%` token.
3. THE SYSTEM SHALL link back to the site with a link `Back to Tickertape` whose address comes from `siteLink()`. THE SYSTEM SHALL write no address by hand.

### Requirement 14: Installable and offline

**User Story:** As a visitor on a train, I want to open the app with no signal after one visit, and add it to my home screen.

#### Acceptance Criteria

1. THE SYSTEM SHALL register a service worker with `registerWorker("stories", navigator)` in a production build, at `<appBase>sw.js` with the scope `<appBase>`. WHEN registration fails or is not supported, THE SYSTEM SHALL carry on online, with no error shown.
2. THE SYSTEM SHALL write `sw.js` and `manifest.webmanifest` into `dist/` as part of `vite build`, with `emitWorker` and `manifestFor("stories", ...)`, so every build, the deploy workflow's and the test's, has both. The worker's cache name SHALL start with `stories-` (Requirement 1 of the deploy spec).
3. THE SYSTEM SHALL link the manifest from `index.html` with the address `withBase` makes. The manifest SHALL name the app `Story dispenser`, with `short_name` `Stories`, and carry a 192 by 192 and a 512 by 512 icon under the app's base.
4. THE SYSTEM SHALL provide the two icons as committed PNG files in `apps/stories/public/icons/`, made by `apps/stories/scripts/make-icons.ts` from a small one-bit picture scaled by whole numbers, with no tool outside the repository.
5. WHEN the app has loaded once and the device goes offline, THE SYSTEM SHALL load from the cache and print a story, with no network.
6. THE SYSTEM SHALL NOT clear, read or write any cache or key that does not start with `stories`.

### Requirement 15: The hidden text copy

**User Story:** As a screen-reader user, I want the whole story as text from the first moment.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep the hidden text copy of the `ScreenPrinter` Control, with every line of the receipt's `plainText`, in the page from before the first row feeds out, and after the feed, a skipped feed and a feed with reduced motion (browser-printing, Requirements 8 and 20.10).
2. THE SYSTEM SHALL mark the canvas `aria-hidden`, as the Control does, and SHALL NOT add a second copy of the text.
3. WHEN a new receipt prints, THE SYSTEM SHALL announce the status line to screen readers with `role="status"`, and SHALL NOT move keyboard focus.
4. THE SYSTEM SHALL let a test find the hidden text copy and the canvases through the app's own wrapper, `[data-testid="receipt"]` (Requirement 7.5). Inside it, the Control renders the text copy as the one element with `role="region"` (class `tt-reader-text`, one `p` per line, as built in `kit/web/src/vue/ScreenPrinter.ts`), and the canvases inside the one element with `aria-hidden="true"` (class `tt-paper`). The tests use the `role` and `aria-hidden` attributes and the wrapper's test id, and no class name.

### Requirement 16: Screen text as data

**User Story:** As the person who edits the words, I want every string in one file that follows the style rules, so that I can change and check them in one place.

#### Acceptance Criteria

1. THE SYSTEM SHALL hold every string the page shows in `apps/stories/src/text.ts`, with the texts of Requirements 2 to 4, 7, 12 and 13 as the defaults, and `{minutes}` style slots filled with `fillText` from `@tickertape/web`.
2. THE SYSTEM SHALL keep every string free of em dashes, en dashes and exclamation marks, and free of the words `null`, `undefined` and `NaN`. Every button label SHALL begin with a verb. A test SHALL check each string, after its slots are filled.
3. THE SYSTEM SHALL show no raw error text. A test SHALL render every state of the Dock, the Offer and the failure notice to a string and find no `null`, `undefined`, `NaN` or empty button.

### Requirement 17: One real browser test

**User Story:** As Tony, I want a test that opens the built page in a real browser, taps one button and finds a receipt on the screen printer, so that I know the page works and not only its parts.

#### Acceptance Criteria

1. THE SYSTEM SHALL include a test that builds the app, serves the build with `vite preview` bound to `127.0.0.1`, opens it in headless Chromium driven by `playwright`, clicks the `Print a 5 minute story` button once, and finds a receipt on the screen printer: a canvas inside `[data-testid="receipt"]` with at least one black dot, and a text copy that holds the story's title. The test SHALL run inside `pnpm test`.
2. THE SYSTEM SHALL name `playwright` as a `devDependency` of `apps/stories`.
3. WHEN the browser file is missing, THE SYSTEM SHALL fail that test with a message that says to run `pnpm exec playwright install chromium-headless-shell`, and SHALL NOT skip the test or pass it.
4. THE SYSTEM SHALL block every request to a host other than `127.0.0.1` in the test, and the test SHALL fail if any such request was tried. No test SHALL use the network.
5. THE SYSTEM SHALL include browser tests, in the same file, for: the Offer (tap the 1 minute button with the switch on, find the notice and its two Choices, tap the second, find a receipt); skipping the feed (with a controlled clock, tap the paper and find the receipt whole with no time passed); reduced motion (the receipt is whole at once); reading first (after the feed the top of the receipt is in view on a page that scrolls as normal, with no scroll box inside it, and the Dock is still in view); the laptop layout (centred, Dock the same width); a repeat (tap the 5 minute button twice with the switch off and find different stories, when the shelf has two or more); a reload (the switch value and the Memory survive); offline (after one load, with the network off, a reload still prints a story); and the keys (after a print and a change of paper, every `localStorage` key starts with `stories`, Requirement 11.3).
6. THE SYSTEM SHALL include a build test that makes a Release_Build and finds no unreviewed story text in `dist/`. The test SHALL look for a needle that survives JSON and bundler escaping: the first run of at least 30 characters in the story's `text` made only of ASCII letters and single spaces. It SHALL fail, and say why, when no story has the status `awaiting-review` (it would prove nothing) and when a story has no such run. THE SYSTEM SHALL check a Local_Build with the same helper and the same needles: every story of `loadStories({ release: false })` has its needle in the built files.

### Requirement 18: Reuse, tests and dependencies

**User Story:** As the person who runs the tests anywhere, I want fast, repeatable tests, and no new moving parts.

#### Acceptance Criteria

1. THE SYSTEM SHALL write the tests for the choice, the Memory, the fallback, the settings and the receipt as unit and property tests with vitest and fast-check, with at least 100 runs for each property, in Node, with no browser, printer or network.
2. THE SYSTEM SHALL tag each property test with `// Feature: story-dispenser, Property N: ...` and name it after the property.
3. THE SYSTEM SHALL keep every decision (the choice, the Offer, the queue, the settings, the receipt, `settleTop`) in plain functions that take their inputs as arguments, so tests use fakes (`FakeStorage` style objects, fake stories, a fixed `random`).
4. THE SYSTEM SHALL add these dependencies and no others: `vue` and `vite` (the same versions as `@tickertape/web`), `playwright`, `fast-check`, `@vue/server-renderer`, and the workspace packages. `NOTICE` SHALL mention `playwright` and `vue` if it names the other bundled dependencies.
5. THE SYSTEM SHALL change no file of `kit/`, `story-library/` or `site/`.
6. THE SYSTEM SHALL end the stage with a record in `records/`, as every stage does.

> Amended by `.kiro/specs/dark-tales/` (Requirement 10): the ghost switch is the Dark tales switch. Saved value `darkTales`, label `Dark tales`, Pool of ghost stories and dark tales (`mark` of `ghost` or `dark`).

## Roadmap answers and where they are met

| Roadmap answer | Requirement |
| --- | --- |
| Stage 5 table: three buttons, Dark tales switch, offline, build version; one click prints a dark tale on screen | 2.1, 2.2, 3, 13, 14, 17.1 |
| Stage 5 and 6 notes: every address works under `/tickertape/`; the web address lives in one setting | 1.3, 1.4 |
| Stage 5 and 6 notes: settings are saved under each app's own name | 11 |
| Stage 5 and 6 notes: the build version shows in each app | 13.1, 13.2 |
| Dark tales switch is on by default; on shows ghost stories first, then dark tales; off shows every story; the app saves the choice | 3.2, 3.3, 3.5 |
| No dead buttons: a shelf with no dark tale still works, says so, offers two one-tap choices (nearest shelf with a dark tale, or any story from this shelf) | 2.3, 4.1 to 4.9 |
| No repeats until every story on the shelf has printed; remembered between visits | 5.2 to 5.8, 11.2 |
| The agent marks each story ghost, dark or neither and records why; Tony confirms it in the review | 3.6 (the dispenser only reads `mark`; the rest is story-library 7 and 8) |
| The shelf report says so if any shelf has no ghost story or fewer than four dark tales | Met by dark-tales 5.1 to 5.3. The dispenser meets the same fact at run time in 4.9 |
| Layout: the machine, one column, receipt from a slot, the story's own receipt is the page | 7.1, 7.4, 7.5, 7.6, 6 |
| Reading first: the receipt tears off and settles with the top of the story in view | 8.1 to 8.4 |
| The slot and the three buttons stay fixed at the bottom while reading | 7.2, 7.3 |
| The feed is quick and can be skipped; one tap on the paper finishes it; reduced motion shows no animation | 9.1 to 9.5 |
| On a laptop the machine sits centred at a sensible width with the Halloween look; not a phone screen on an empty page | 10.1 to 10.4 |
| The hidden text copy for screen readers stays | 15 |
| Stage 3 must support this: finish-feed call and reduced motion | Met in browser-printing 16.14 and 20. Used in 9.2 and 9.3 |
| Stage 4: unreviewed stories show only in local builds, marked "awaiting review" | 1.5, 2.6 |
| Stage 6: both apps installable and offline, each service worker scoped to its path, every cache name and settings key starts with the app's name | 11.1, 11.2, 14.1 to 14.6 |
| Stage 6: every address is a real file; each app links back to the site | 1.4, 13.3 |
| Stage 6: the release build leaves out every unreviewed story | 1.5, 17.6 |
| Stage 6: every published page shows the build version | 13.1 |
| Receipt built from component pieces in `apps/stories/src/receipt/` (structure steering) | 6.1 |
| Tony's rule: a test opens the built page in a real browser, taps a shelf button once, and finds a receipt on the screen printer | 17.1 to 17.4 |

## Amended by morning fix 1e (4 December 2026)

Requirement 11.3 changes in one place: the printer setting is no longer `stories:device`. The Story dispenser, the site and the Morning Paper share the key `tickertape:printer:1` (browser-printing, Requirement 4.6), so every key after a visit starts with `stories`, except that one.
