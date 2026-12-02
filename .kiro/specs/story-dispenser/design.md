# Design Document

## Overview

The Story dispenser is a thin app. Every hard part already has an owner, and this design only joins them.

```
@tickertape/story-library  --loadStories({release})-->  [build time, Vite plugin]  -->  bundled Story[]
                                                                                           |
tap on a Shelf_Button --> chooseStory(stories, shelf, darkTales, memory, random)           v
        |                        |  story + new Memory (saved)         Offer (notice + Choices)
        |                        v
        |             buildReceipt(story, printer)   masthead, textLine, dropCap, ornament, stub, cut
        |                        |   componentParts(everydaySkin) + contextFor + expand
        |                        v
        +-----------> usePrinting.print()  --layout--render--escposDriver--> Screen_Printer (or USB)
                                   |                                              |
                          job done --> tearOff() --> settleTop(...) scrolls to the top of the receipt
```

The choosing, the Offer, the queue, the settings, the receipt and the scroll sum are plain functions in `apps/stories/src/`. The page is a few render-function components over them and over the Controls of `@tickertape/web/vue`. A decision that is not in a plain function has no test, so none is made in a component.

## Research

What was read, and what each finding decided.

1. **The Offer is still a first-class screen.** The dark-tales library has ten stories per shelf and at least four dark tales on each. In the Local_Build no shelf starts in the no-dark-tale case. In a release build it can, because only stories Tony has reviewed ship. So the Offer keeps its own tests and its own browser test, and a judge's first tap on any button must not look broken.
2. **Reserves and release.** `loadStories({ release: true })` returns reviewed stories only. Until Tony has read stories, a release holds none. *Decision:* the app never assumes a shelf has a story. `chooseStory` returns an Offer for a shelf with no story, and a build with no story at all says so. The publish workflow's release check is what stops an empty shelf going live. The app still must not crash.
3. **Bundling the stories.** `loadStories` is built to run in a browser, but a bundle that imports the library holds the text of every story in it, reviewed or not. A Release_Build would then ship the unreviewed text inside its JavaScript, even if the page never showed it. The deploy spec fixes the other half: apps choose the build mode with `storiesForBuild(env, loadStories)`. *Decision:* a Vite plugin calls `storiesForBuild(process.env, loadStories)` in Node, at build time, and turns the result into a virtual module, `virtual:stories`, that holds exactly those stories as JSON. The app imports that module and never imports `@tickertape/story-library` in the browser. The Release_Build then holds no unreviewed text, and a build test scans `dist/` to prove it (Requirement 1.5). The same plugin works out each story's word count with `countWords` in Node and puts it in the module as `words`, so the browser never imports `countWords` or any other runtime code of the library (Requirement 1.8). As a second guard, `storiesConfig` lists the library's `storyLibraryRelease` plugin (Requirement 1.9).
4. **Render functions, not single-file components.** The Controls of `@tickertape/web/vue` are `defineComponent` with a render function. The root `pnpm typecheck` is `tsc -p tsconfig.json` and cannot read `.vue` files. *Decision:* every component in the app is a render function in a `.ts` file. No Vue compiler plugin, no `vue-tsc`, and `pnpm typecheck` covers the whole app.
5. **The paper comes out of a slot at the bottom.** The screen printer draws rows top to bottom, so the newest rows are at the bottom of the paper. A slot fixed at the bottom of the screen fits that: while the feed runs, the page stays scrolled to its end, so the newest rows sit just above the Slot and the paper looks as if it pushes up out of it. When the job is done, the top of the story is what the visitor wants. Tony asked for a normal page, not a box with its own scroll bar: he reads down by scrolling the page. *Decision:* the page scrolls, the Dock is fixed, and nothing inside the page is a scroll box. Follow the feed to the bottom of the page, then `tearOff` and scroll the page to put the top of the receipt in view with `settleTop`. This gives "reading comes first" with no change to the kit.
6. **Skipping and reduced motion are the kit's job.** Browser-printing Requirement 20 and Properties 28 to 30 prove that `finishFeed` and `reducedMotion` change the drawing and nothing else. *Decision:* the dispenser only wires them (`skip` to `finishFeed`, `reducedMotion: browserReducedMotion`) and proves the wiring in a real browser. It does not test the kit's property again.
7. **A tap during a feed.** `usePrinting` holds one job at a time. A Shelf_Button must never be dead, and the feed lasts up to 4 seconds. *Decision:* a tap during a feed finishes the feed and queues that shelf. When the job ends, the queued shelf prints. A later tap replaces the queue. `nextAfterTap` is a pure function, so the rule is tested without a browser.
8. **Dropping a cap on a long first paragraph.** The `dropCap` piece takes at most 600 characters. A story's first paragraph can be longer, and the story must never be trimmed. *Decision:* `splitFirstParagraph` cuts the paragraph at the last sentence end within 600 characters, or the last word end. The first part goes to the piece. The rest is a `textLine` straight after it, with no blank line. No word changes. The only visible effect is that the paragraph's wrap point sits after the cap block. This is a known shortcut, noted in the file: a cleaner fix is a larger `text` limit in `dropCap`, which is a change to the component-library spec and is not made here.
9. **The skin.** The Halloween skin makes the body role bold, and a whole story in bold is harder to read. *Decision:* the Receipt uses `everydaySkin` and the page carries the Halloween look. `skinFor` is not a function. The constant is `everydaySkin`, and a later change is one line.
10. **The key names.** The browser-printing build first saved the device choice under `tickertape:<appName>:device`. Tony's rule is that every settings key starts with the app's name, and the deploy spec's `clearOwnData("stories", ...)` only removes keys that do. *Decision:* the orchestrator changes the kit, after the browser-printing build merges, so that the device key is `<appName>:device`, which is `stories:device`. This spec is written to that. The dispenser saves its own two keys with `settingsKey`, calls `clearOwnData` nowhere, and a browser test lists every `localStorage` key after a print and a change of paper and checks that each starts with `stories` (Requirement 11.3). The dispenser build starts after the kit change.
11. **Tests need a real browser here, once.** The tech steering says tests pass with no browser. Tony's rule for this stage is a test that opens the built page in a real browser and finds a receipt after one tap. *Decision:* one test file, `test/browser/dispenser.browser.test.ts`, uses `playwright` with Chromium headless shell. It runs inside `pnpm test`. All its traffic is to `127.0.0.1`, and any other host is blocked and fails the test. Everything else in the app is tested with no browser. If the browser file is missing, the test fails with the install command instead of skipping.
12. **Clock control in the browser.** Playwright's `page.clock.install()` makes timers wait for the test. The kit has no clock of its own: `usePrinting` takes a `Clock` (`{ sleep(ms) }`) from the page, and `@tickertape/web/dom` exports none. The app therefore passes its own timer clock, `{ sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }`, from `apps/stories/src/clock.ts`. It waits with `setTimeout`, so with Playwright's clock installed the feed stands still until the test advances it. That lets one test prove "a tap on the paper finishes the feed with no time passed". Unit tests pass a fake clock through `createStoriesApp`. If the DOM entry of `@tickertape/web` exports a clock by the time this stage is built, the app may use it, as long as it waits with timers.
13. **Offline.** `registerWorker` and `emitWorker` come from `@tickertape/deploy`. The worker is written into `dist/` by the same Vite build that makes the page, so the deploy workflow and the tests get an identical result. `127.0.0.1` counts as a secure context, so the offline test can register the worker over plain HTTP.

## Architecture

```
apps/stories/
  package.json              @tickertape/app-stories; scripts dev, build, preview, test; devDependencies
  tsconfig.json             extends the base; include src, test, vite, scripts, vite.config.ts
  index.html                title text, the one line, the version element, the manifest link, #app, the way home
  vite.config.ts            storiesConfig({ env, outDir? }) and the default config
  vite/
    plugin.ts               storiesPlugin: virtual stories module, stampPage, sw.js and manifest at build
    stories-module.ts       renderStoriesModule(stories): string; adds words with countWords, in Node
  scripts/
    make-icons.ts           draws the two icons with the core's PNG driver
  public/icons/             icon-192.png, icon-512.png (committed)
  src/
    main.ts                 the browser glue: storage, random, worker; mounts the app
    clock.ts                timerClock: the Clock the app gives usePrinting (setTimeout)
    app.ts                  the root component: state, wiring of usePrinting, the queue, the scroll
    virtual-stories.d.ts    declares "virtual:stories"
    text.ts                 SCREEN_TEXT of the app, OVERRIDES for the kit's text, labelFor
    shelves.ts              SHELF_BUTTONS, nearestShelf, shelvesWith
    choose.ts               chooseStory, Memory, emptyMemory, Offer, Choice, offerFor
    tap.ts                  nextAfterTap
    settings.ts             loadSettings, saveSettings, loadMemory, saveMemory, StorageLike
    settle.ts               settleTop
    theme.ts                PALETTE, contrast, TEXT_PAIRS
    style.css               the Halloween look and the Machine layout, no network assets
    ui/
      dock.ts               Dock: the Slot, the Dark_Switch, three Shelf_Buttons
      offer.ts              OfferNotice
      notice.ts             FailureNotice for a receipt that could not be built
    receipt/
      index.ts              buildReceipt(story, printer, options)
      parts.ts              receiptParts(story): the part list before expand
      paragraphs.ts         paragraphsOf, splitFirstParagraph
      format.ts             formatWords, bylineOf, tagline, stub text
  test/
    helpers/                fake-storage.ts, arbitraries.ts, reading-text.ts, stories.ts, build.ts
    browser/                dispenser.browser.test.ts
    *.test.ts               the unit and property tests named in tasks.md
```

The root `package.json` and `pnpm-workspace.yaml` need no change (`apps/*` is already listed). The root `tsconfig.json` already includes `apps`.

## Components and Interfaces

### Shelves (Requirements 2, 4)

```ts
import type { Shelf, Story } from "@tickertape/story-library";   // types only, erased at build

interface ShelfButton { shelf: Shelf; minutes: 1 | 3 | 5; label: string }
const SHELF_BUTTONS: readonly ShelfButton[];                       // 1, 3, 5, in order
function nearestShelf(from: Shelf, candidates: readonly Shelf[]): Shelf | null;
```

`nearestShelf` ignores `from` itself, picks the candidate whose minutes differ least from `from`'s, and takes the shorter one on a tie. It returns null for no candidate. `SHELVES` and `SHELF_MINUTES` are values, so the app reads them as numbers it keeps in `shelves.ts` (`[1, 3, 5]`, minutes equal to the shelf) with a unit test that they equal the library's. This keeps the library's runtime code out of the browser bundle (Research 3). The types come from the library with `import type`.

### The story the app holds (Requirements 1.8, 6.2)

```ts
import type { Story } from "@tickertape/story-library";   // type only
type ShownStory = Story & { words: number };               // words = countWords(text), worked out in the Vite plugin
```

The virtual module holds `ShownStory[]`. Every function in `apps/stories/src/` that takes a story takes a `ShownStory`, shows `words` and never counts. `chooseStory` and `receiptParts` below take `ShownStory`.

### Choosing (Requirements 4, 5)

```ts
interface ShelfMemory { seen: readonly string[]; last: string | null }
type Memory = Readonly<Record<Shelf, ShelfMemory>>;
const emptyMemory: Memory;

interface Choice { shelf: Shelf; darkTales: boolean; label: string }
interface Offer { reason: "no-dark" | "empty-shelf" | "empty-build"; title: string; choices: readonly Choice[] }

type Outcome =
  | { kind: "story"; story: Story; memory: Memory }
  | { kind: "offer"; offer: Offer };

function chooseStory(input: {
  stories: readonly Story[]; shelf: Shelf; darkTales: boolean; memory: Memory; random: () => number;
}): Outcome;
```

`chooseStory` works like this.

1. `onShelf` is the stories whose `shelf` equals the tapped shelf. `pool` is `onShelf`, or its stories with `isDark(story.mark)` when `darkTales`.
2. When `pool` is empty, it returns `offerFor(...)` (below).
3. `fresh` is `pool` without the ids in `memory[shelf].seen`. When `darkTales` is true and `fresh` holds ghost stories (`mark` `ghost`), `fresh` is narrowed to them, so a Round prints its ghost stories before its dark tales. When `fresh` is empty, a new Round starts: `seen` loses every id of `pool` (ids of stories outside `pool` stay), and `fresh` is `pool`. When `pool` holds more than one story and `last` is set, `last` is taken out of `fresh`. Taking one out leaves at least one, because `last` is one id.
4. The story is `fresh[min(floor(random() * fresh.length), fresh.length - 1)]`. The clamp keeps an out-of-range `random` safe.
5. The new Memory for that shelf is `{ seen: [...seen, story.id], last: story.id }`. Other shelves are the same objects as before. Nothing is changed in place.

`offerFor(stories, shelf, darkTales)` builds the Offer.

- `onShelf` not empty and `darkTales` true: reason `no-dark`, title `There is no dark tale that short.` Choices: (a) the nearest other shelf that has a ghost story or a dark tale, `{ shelf, darkTales: true }`, label `Print a dark tale from the {minutes} minute shelf`; then (b) `{ shelf: tapped, darkTales: false }`, label `Print any {minutes} minute story`. Choice (a) is left out when no shelf has a dark tale.
- `onShelf` empty and the build has stories: reason `empty-shelf`, title `This shelf has no stories in this build.` One Choice, whatever the switch: the nearest shelf with any story, `{ shelf, darkTales: false }` (Requirement 4.6).
- The build has no story: reason `empty-build`, title `This build has no stories yet.` No Choices.

A Choice is run by calling `chooseStory` again with the Choice's `shelf` and `darkTales`, and the same Memory. It cannot return an Offer, because the Choice was only offered for a non-empty Pool (Property 7). The Dark_Switch is not changed.

### The queue (Requirement 2.4)

```ts
type Pending = Shelf | null;
type TapResult = { start: Shelf } | { queue: Shelf; finishFeed: true };
function nextAfterTap(busy: boolean, shelf: Shelf): TapResult;
function afterJob(pending: Pending): { start: Shelf } | null;
```

`nextAfterTap(false, s)` is `{ start: s }`. `nextAfterTap(true, s)` is `{ queue: s, finishFeed: true }`. The root component keeps `pending`. A tap sets it. When the job state leaves `drawing` or `sending`, `afterJob(pending)` says what to print, and the component clears `pending`. A job that ends in `failed` still prints the queued shelf, so a visitor is never stuck behind a failure.

### Settings and Memory (Requirements 5.8, 11)

```ts
interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
interface Settings { darkTales: boolean }

const SETTINGS_KEY: string;      // settingsKey("stories", "settings")  = "stories.settings"
const SEEN_KEY: string;          // settingsKey("stories", "seen")      = "stories.seen"
function loadSettings(storage: StorageLike | undefined): Settings;
function saveSettings(storage: StorageLike | undefined, settings: Settings): void;
function loadMemory(storage: StorageLike | undefined, stories: readonly Story[]): Memory;
function saveMemory(storage: StorageLike | undefined, memory: Memory): void;
```

`settingsKey` returns a `Result`, so the two constants are made once, at load, and the module throws at import if `"stories"` were ever an invalid app name. That is a programmer error that a unit test catches first. `loadSettings` returns `{ darkTales: true }` unless the stored value parses to an object whose `darkTales` is exactly `true` or `false`. `loadMemory` parses the JSON, checks `version` is 1, and for each shelf keeps `seen` ids that are strings and are the id of a story on that shelf in the current build, without repeats, and `last` only when it is such an id. Everything else is the empty Memory. A `getItem` or `setItem` that throws, or a missing storage, is caught: load gives the default and save does nothing.

The saved Memory JSON is `{"version":1,"shelves":{"1":{"seen":[],"last":null},"3":{...},"5":{...}}}` with the keys in that order.

### Scroll (Requirement 8)

```ts
function settleTop(input: { receiptTop: number; scrollTop: number; gap: number }): number;
```

It returns `max(0, scrollTop + receiptTop - gap)`: the new page scroll that puts the top of the receipt `gap` pixels below the top of the screen. `receiptTop` is the `top` of `getBoundingClientRect()` of the `[data-testid="receipt"]` wrapper. The component calls `settleTop`, then `window.scrollTo({ top, behavior })` with `behavior` `"auto"` when `browserReducedMotion()` is true and `"smooth"` otherwise. While the feed runs, the component scrolls the page to its end each time the job reports more progress: `window.scrollTo({ top: document.documentElement.scrollHeight })`. The scrolling functions are options of `createStoriesApp`, so tests pass fakes.

### The receipt (Requirement 6)

```ts
function receiptParts(story: Story): readonly unknown[];                         // before expand
function buildReceipt(story: Story, printer: PrinterProfile): { ok: true; document: ReceiptDocument } | { ok: false; message: string };
function paragraphsOf(text: string): string[];                                  // text.split("\n\n")
function splitFirstParagraph(paragraph: string, limit: number): { cap: string; rest: string };
```

`receiptParts` returns, in order:

```
{ name: "masthead", title: "Tickertape", tagline: "A 5 minute story" }
{ name: "textLine", text: [{ text: story.title, bold: true }] }
{ name: "textLine", text: [{ text: "by " + story.author, bold: false }] }
{ name: "textLine", text: [{ text: "Translated by " + story.translator, bold: false }] }   // only with a translator
{ name: "textLine", text: [{ text: "Awaiting review. This story is not in the published build.", bold: false }] }   // only for awaiting-review
{ name: "ornament", length: "short" }
{ name: "blankLine" }
{ name: "dropCap", text: <cap> }                                                // first paragraph, or its start
{ name: "textLine", text: [{ text: <rest>, bold: false }] }                     // only when the paragraph was split
{ name: "blankLine" }, { name: "textLine", ... }                                // each later paragraph
{ name: "blankLine" }
{ name: "ornament", length: "full" }
{ name: "textLine", text: [{ text: "1887 edition. Public domain.", bold: false }] }
{ name: "stub", title: "Story ticket", code: "1,042 words", note: "Ghost story, 5 min" }
{ name: "cut" }
```

`buildReceipt` calls `contextFor(printer)`, then `expand({ version, parts }, componentParts(everydaySkin), standardRegistry, undefined, context)`, and returns the expanded document or `{ ok: false }` with a short plain message when either refuses. It does not throw. `format.ts` holds `formatWords(n)` (a comma every three digits, no `Intl`, so the text is the same on every machine), `bylineOf` and the fixed texts.

`splitFirstParagraph(paragraph, limit)` returns `{ cap: paragraph, rest: "" }` when the paragraph is within `limit` characters. Otherwise it looks in the first `limit` characters for the last sentence end (`.`, `!` or `?`, optionally followed by a closing quote, then a space) and cuts after it. With none, it cuts at the last space. With no space either (a single word over the limit, which no story has), it cuts at `limit`. `cap` and `rest` have no leading or trailing space, and `cap + " " + rest` equals the paragraph.

The `dropCap` piece's own rules (a letter, never a quotation mark; plain text when it starts with a digit) are not repeated here.

### The page and its components (Requirements 3, 4, 7, 10, 12)

```ts
const Dock = defineComponent({ props: { darkTales: Boolean, text: Object }, emits: ["shelf", "dark"] });
const OfferNotice = defineComponent({ props: { offer: Object, text: Object }, emits: ["choose"] });
const FailureNotice = defineComponent({ props: { message: String, text: Object } });
```

`Dock` renders, in order: the Slot (`div.slot`, `aria-hidden="true"`), the Dark_Switch (`button type="button" role="switch" aria-checked`), its one-line hint, and a `div.shelves` with the three `button type="button"` Shelf_Buttons. It never disables a button. `OfferNotice` renders a `section role="status"` with the title and one button for each Choice. `FailureNotice` renders the failure, the steps and nothing from the original error.

The root component (`app.ts`) composes the page:

```
<header class="page-head"> in index.html: h1, the one line, the build version, the way home
<div id="app">
  <div class="machine">
    <main class="paper-area" data-testid="paper-area">   (normal flow, not a scroll box)
      OfferNotice | FailureNotice (at most one)
      <div data-testid="receipt"> ScreenPrinter  (Control: canvas tiles, hidden text copy) </div>
      PrinterStatus  (Control)
      ErrorNotice, BrowserNote, PrinterConnect  (Controls)
      <details class="printer-settings"> PaperPicker </details>
    </main>
    <footer class="dock" data-testid="dock"> Dock </footer>
  </div>
</div>
```

The test ids are for the browser test and carry no style. The root component:

- builds the printing state with `usePrinting({ document, profile: GENERIC_58MM, appName: "stories", env: browserEnv(), reducedMotion: browserReducedMotion })` and passes `text: mergeText(OVERRIDES)`;
- on `shelf(s)`: calls `nextAfterTap(busy, s)`. For `start`, it removes any Offer, runs `chooseStory`, saves the Memory, builds the Receipt for the profile in use, sets it as the document and calls `print()`. For an Offer it shows `OfferNotice` and prints nothing. For `queue`, it sets `pending` and calls `finishFeed()`;
- on `choose(choice)`: runs `chooseStory` for the Choice and prints the story;
- on `dark(value)`: saves the setting and removes any Offer;
- on `skip` from the ScreenPrinter: calls `finishFeed()`;
- on the job leaving `sending` for `done`: calls `tearOff()`, then scrolls with `settleTop`; then runs `afterJob(pending)`.

How the hook takes the document (a ref, a getter, or an argument of `print`) is decided by `kit/web/src/vue/`. The task that writes `app.ts` reads that file first and sets the document the way the hook asks. The decision above stays the same either way.

### The page's look (Requirement 10)

`style.css` holds the layout rules. Names here are the contract with the browser test.

```css
body { margin: 0; min-height: 100dvh; background: <PALETTE.page> }
.machine { width: 100%; /* 44rem from 640px up, design pass round 4 */ margin-inline: auto; padding-bottom: <dock height + gap> }
.paper-area { /* no height and no overflow: it is in the normal flow of the page */ }
.dock { position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 100%; /* 44rem from 640px up */ }
.dock button { min-height: 44px; min-width: 44px }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important } }
```

The page scrolls and the Dock is fixed. The padding at the end of the Machine lets the last row scroll above the Dock, so the Dock never covers it (Requirement 7.3). Nothing inside the page is a scroll box (Requirement 7.8). On a phone the Machine is the whole width. On a laptop it is 30 rem wide and centred, on a page that is dark from edge to edge. `theme.ts` holds the palette as hex strings, and `style.css` takes the same values (a test reads both and checks they agree, so the contrast test is about the colours that are used).

```ts
const PALETTE: { page: string; machine: string; ink: string; accent: string; button: string; buttonInk: string };
function contrast(a: string, b: string): number;          // WCAG relative luminance ratio, 1 to 21
const TEXT_PAIRS: readonly (readonly [keyof typeof PALETTE, keyof typeof PALETTE])[];
```

### Build plugin (Requirements 1, 13, 14)

```ts
function storiesPlugin(o: { env: Record<string, string | undefined>; now?: () => Date }): Plugin;
function renderStoriesModule(stories: readonly Story[]): string;   // "export default " + JSON.stringify(stories.map(s => ({ ...s, words: countWords(s.text) }))) + ";"
function storiesConfig(o: { env: Record<string, string | undefined>; outDir?: string }): InlineConfig;
```

`storiesPlugin` does three jobs. It is the only file under `apps/stories/` that imports `countWords` or `loadStories` as values, and it runs in Node.

1. `resolveId` and `load` for `virtual:stories`: `renderStoriesModule(storiesForBuild(env, loadStories))`. It is the only file that imports `@tickertape/story-library` as a value.
2. `transformIndexHtml`: `stampPage(html, version)` with `readBuildVersion(env, now)`. `readBuildVersion` and `stampPage` return a `Result`. The plugin throws the failure's message, so a bad commit variable stops the build. `index.html` holds `%BUILD_VERSION%`, the manifest link and the home link as tokens, and `transformIndexHtml` fills the last two with `withBase(appBase("stories"), "manifest.webmanifest")` and `siteLink()`. `withBase` always takes the base and the path, two arguments, and returns a `Result`, which the plugin unwraps the same way.
3. `writeBundle`: lists the files in `outDir`, then writes `sw.js` with `emitWorker({ app: "stories", base, version, files })`, where `base` is `appBase("stories")`, `version` is the Build_Version `{ commit, date }` that `readBuildVersion` returned, and `files` is the list of base-prefixed paths of the bundle, each made with `withBase(base, path)` (the deploy spec's Worker_Config, `{ app, base, version, files }`), and `manifest.webmanifest` with `manifestFor("stories", { name: "Story dispenser", shortName: "Stories", themeColor, backgroundColor, icons })`. The task reads `kit/deploy/src/worker.ts` first and follows its types if the spelling differs from the deploy spec's Worker_Config. The orchestrator adds the same `playwright install` step to the publish workflow, which belongs to the deploy build and is not touched here (Requirement 17.3).

`storiesConfig` returns `{ base, define, plugins: [storyLibraryRelease({ release: isReleaseBuild(env) }), storiesPlugin(...)], build: { outDir } }` with `base` and `define` from `viteSettings("stories", version)`. `storyLibraryRelease` comes from `@tickertape/story-library/release-plugin`. It is Node-side code and is not in the browser bundle. Here it is a second guard (Requirement 1.9): the stories reach the app through the virtual module, so no story file is in the bundle graph and the plugin changes nothing today. A unit test checks that `storiesConfig(...).plugins` holds a plugin with the name that `storyLibraryRelease()` gives, so that a later import cannot bypass it (story-library Requirement 18.6). The default export of `vite.config.ts` is `defineConfig(() => storiesConfig({ env: process.env }))`. The browser test and the build test call `build(storiesConfig({ env, outDir }))` themselves, so they exercise the same code the workflow does.

A known risk: Vite loads `vite.config.ts` by bundling it, and a workspace package that exports TypeScript source may be read as a node module and fail to load. If the config does not load, the build script becomes `vite build --configLoader runner`, which runs the config through Vite's own module runner and accepts TypeScript workspace packages. The task says so, and nothing else changes.

### Icons (Requirement 14.4)

`scripts/make-icons.ts` holds a 16 by 16 one-bit picture of a ghost as 16 strings, scales it by 12 (to 192) and by 32 (to 512) with no smoothing, adds a border of the page colour, builds a `Bitmap` and writes each file with `getDriver("png")` or `pngDriver` from `@tickertape/core`. It runs with `node --import ./kit/core/scripts/register.mjs apps/stories/scripts/make-icons.ts`. The two PNGs are committed. A test decodes them and checks their sizes.

## Data Models

Plain data throughout. The only state that outlives a visit is two small JSON values in `localStorage`. The stories are build-time data. Nothing the app holds comes from the network.

```
stories.settings  {"darkTales":true}
stories.seen      {"version":1,"shelves":{"1":{"seen":[],"last":null},"3":{"seen":[],"last":null},"5":{"seen":["poe-shadow-a-parable"],"last":"poe-shadow-a-parable"}}}
stories:device   (kept by @tickertape/web, after the orchestrator's kit change: profile, paperMm, printWidth)
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Each one below names the requirement it checks. Tests use fast-check with at least 100 runs, and each test is named after its property.*

Generators: `arbStory` makes a Story with a random id, shelf from `[1, 3, 5]`, mark (`ghost`, `dark` or `neither`), and short ASCII text. `arbLibrary` makes 0 to 12 stories with unique ids. `arbMemory(library)` makes a Memory whose ids are drawn from the library, per shelf.

### Property 1: A story comes from the Pool

For any library, shelf, switch, Memory and `random`, when `chooseStory` returns a story, it is on the tapped shelf, it has `isDark(mark)` when `darkTales` is true, and it is a ghost story whenever an unprinted ghost story was in the Pool, and the new Memory lists it as last and as seen on that shelf.

**Validates: Requirements 3.3, 3.4, 5.1, 5.2**

### Property 2: A round prints every story once

For any library, shelf and switch whose Pool holds `k` stories, from an empty Memory, `k` calls in a row (each fed the Memory the last one returned, with any `random`) return `k` different stories, and together they are the Pool. The next `k` calls do the same.

**Validates: Requirement 5.4**

### Property 3: A new round never repeats the last story

For any Pool of two or more stories, and any `random`, the first story of a new Round is never the last story of the one before.

**Validates: Requirement 5.3**

### Property 4: A print changes one shelf's Memory and nothing else

For any call, the Memory of the other two shelves is the same object as before, the inputs are deep-equal to copies made before the call, and ids on the tapped shelf that are outside the Pool stay in `seen` after a new Round.

**Validates: Requirements 5.5, 5.7**

### Property 5: The same inputs give the same result

For any inputs, two calls to `chooseStory` give deep-equal results. Two different `random` functions that return the same numbers give the same story.

**Validates: Requirement 5.6**

### Property 6: An empty Pool gives an Offer and no story

For any library, shelf and switch, `chooseStory` returns an Offer if and only if the Pool is empty. A story comes back in every other case.

**Validates: Requirement 4.1**

### Property 7: No dead buttons

For any library with at least one story, any shelf and any switch value, every Offer has at least one Choice, and every Choice, run with `chooseStory`, returns a story and not an Offer. For a library with no story, the Offer has the reason `empty-build` and no Choice. For an Offer with the reason `empty-shelf`, there is exactly one Choice, `{ shelf, darkTales: false }`, and `shelf` is the nearest shelf that has any story (Requirement 4.6).

**Validates: Requirements 4.3, 4.6, 4.7**

### Property 8: The Offer follows the rules of the roadmap

For any library with the Dark_Switch on and a shelf that has stories and no ghost story or dark tale, the Offer's reason is `no-dark`, its title is `There is no dark tale that short.`, its second Choice is `{ shelf: tapped, darkTales: false }`, and its first (when any shelf has a ghost story) is `{ shelf: n, darkTales: true }` where `n` is the nearest other shelf with a ghost story or dark tale, the shorter on a tie.

**Validates: Requirements 4.2, 4.3, 4.4, 4.9**

### Property 9: The last tap wins

For any sequence of taps and job endings, the shelf that prints after a job ends is the last shelf tapped during that job. A tap when no job runs starts that shelf at once and queues nothing. A tap during a job asks for `finishFeed`.

**Validates: Requirements 2.3, 2.4**

### Property 10: Settings round-trip under their own keys

For any `darkTales` value and any Memory built from a library, `loadSettings` after `saveSettings` returns the value, and `loadMemory` after `saveMemory` returns an equal Memory. The fake storage holds exactly two keys, `stories.settings` and `stories.seen`, and both start with `stories.`. Saving changes no other key.

**Validates: Requirements 3.5, 5.8, 11.1, 11.2, 11.3**

### Property 11: Bad stored values give defaults and never throw

For any stored string (random text, valid JSON of the wrong shape, a wrong version, a `darkTales` that is not a boolean, ids that are numbers), and for storage that is missing or whose `getItem` or `setItem` throws, `loadSettings` returns `{ darkTales: true }`, `loadMemory` returns the empty Memory (or the parts of it that are valid), and `saveSettings` and `saveMemory` do not throw.

**Validates: Requirements 3.2, 11.4, 11.5**

### Property 12: A loaded Memory holds only live ids

For any stored Memory and any library, every id in the loaded Memory is the id of a story of that shelf in the library, with no repeats, and `last` is null or one of them. A Memory saved for one library and loaded for a library without some of its stories loses exactly those ids.

**Validates: Requirement 5.8**

### Property 13: The receipt keeps every word, in order

For any story (random paragraphs, with long first paragraphs, quotation marks and digits at the start) and each of the widths 384, 512 and 576 dots, the Reading_Text of the laid-out Receipt contains the Reading_Text of `story.text` as one run, in order. The same holds for every story of `loadStories({ release: false })` at 58 mm and 80 mm.

**Validates: Requirements 6.3, 6.4, 6.6, 6.7**

### Property 14: Nothing is cut or dropped

For every story of `loadStories({ release: false })` at 58 mm and 80 mm, and for random stories whose characters are all printable, the layout report holds no note of the kinds `truncated`, `part-removed`, `budget-exceeded`, `unsupported-character` or `column-dropped`.

**Validates: Requirement 6.5**

### Property 15: The receipt uses the pieces, in the agreed order

For any story, `receiptParts` starts with a `masthead`, has `ornament` parts and one `dropCap`, ends with a `stub` and a `cut`, has `Translated by` exactly when the story has a translator, and has the awaiting-review line exactly when `status` is `awaiting-review`. The `stub` code is `formatWords(words)` and its note is `Ghost story, N min`, `Dark tale, N min` or `Story, N min`.

**Validates: Requirements 2.6, 6.1, 6.2**

### Property 16: Splitting the first paragraph loses nothing

For any paragraph and any limit of at least 20, `splitFirstParagraph` returns a `cap` of at most `limit` characters, and `cap + " " + rest` (or `cap` alone when `rest` is empty) equals the paragraph. A paragraph within the limit is returned whole. A cut is at a sentence end when the first `limit` characters hold one, and at a word end otherwise.

**Validates: Requirement 6.6**

### Property 17: Text stays inside the pieces' limits

For any story, every text option of `masthead` and `stub` is within the piece's own limit, so `expand` accepts the document. `buildReceipt` returns `ok: true` for every story of the library at both papers, and `ok: false` with a plain message, and no throw, for a document that `expand` refuses (a story whose title is not text).

**Validates: Requirements 6.8, 6.11**

### Property 18: The same story prints the same dots

For any story and each paper, laying out and rendering `buildReceipt` twice gives equal Bitmaps.

**Validates: Requirement 6.10**

### Property 19: The paper scrolls to the top of the receipt

For any numbers, `settleTop` returns a value that is at least 0, and applying it moves the receipt's top to `gap` below the top of the screen, unless it would pass 0. It is the same value when applied twice to the result.

**Validates: Requirements 8.2, 8.6**

### Property 20: Every pair of colours reads

For every pair in `TEXT_PAIRS`, `contrast` is at least 4.5. `contrast(a, a)` is 1 and `contrast(black, white)` is 21. The hex values in `style.css` equal those of `PALETTE`.

**Validates: Requirement 10.4**

### Property 21: The words follow the style rules

For every string in `SCREEN_TEXT` and `OVERRIDES`, after its slots are filled, there is no em dash, en dash or exclamation mark, no `null`, `undefined` or `NaN`, and every button label begins with a verb from a fixed list (`Print`).

**Validates: Requirements 16.1, 16.2**

### Property 22: Rendered states hold no null and no dead button

For `Dock` (switch on and off), `OfferNotice` (each reason, with and without Choices) and `FailureNotice`, rendered with `@vue/server-renderer`, the HTML holds no `null`, `undefined`, `NaN` or empty button. `Dock` holds exactly three Shelf_Buttons labelled as in Requirement 2.1, none with `disabled`, one `role="switch"` with `aria-checked` equal to the prop, and a `Slot` marked `aria-hidden`.

**Validates: Requirements 2.1, 2.3, 3.1, 16.3**

### Property 23: A release holds no unreviewed text

For a Release_Build made by `build(storiesConfig(...))` into a temporary folder, no file of `dist/` contains the needle of any story whose `status` is `awaiting-review` in `loadStories({ release: false })`. The needle (`needleOf` in `test/helpers/needle.ts`) is the first run of at least 30 characters of the story's `text` that holds only ASCII letters and single spaces, so JSON and bundler escaping cannot change it. The property fails when no story is awaiting review, and when a story has no such run. For a Local_Build, the same helper finds the needle of every story of `loadStories({ release: false })`.

**Validates: Requirements 1.5, 17.6**

### Property 24: Nothing is fetched

A scan of `apps/stories/src/` finds no `fetch(`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `import(` of an address. A scan of the built `dist/index.html` and `dist/assets/*.js` finds no `src`, `href` or `url(` that starts with `http://`, `https://` or `//`, apart from namespace strings such as `http://www.w3.org/2000/svg` in Vue's code, which the scan lists by name. In the browser test, every request is to `127.0.0.1`.

**Validates: Requirements 1.6, 17.4**

## Unit and golden tests

- **Shelves**: `nearestShelf(1, [3, 5])` is 3; `nearestShelf(3, [1, 5])` is 1 (a tie goes to the shorter); `nearestShelf(5, [])` is null. `SHELF_BUTTONS` equals the library's `SHELVES` and `SHELF_MINUTES`. **Validates: 2.1, 4.4**
- **The real library**: with `loadStories({ release: false })`, every shelf with the switch on gives a story and no Offer, because every shelf has at least four dark tales. This test reads the data, so it states its premise in its name and fails with a message that names the fact that changed. **Validates: 4.9**
- **Receipt text**: for a fixed story, the plain text of the laid-out Page holds `Tickertape`, `A 5 minute story`, the title, `by `, `Story ticket`, `1,042 words` and `1887 edition. Public domain.` in that order. **Validates: 6.2**
- **Receipt look**: a golden image for a fixed fake story at 58 mm and at 80 mm, compared dot for dot with `checkGolden` from `kit/core/test/raster/golden.helpers.ts`. `UPDATE_GOLDEN=1` is used once, in the golden task, and the PNGs are looked at by eye. **Validates: 6.1, 6.9, 6.10**
- **Icons**: `icon-192.png` and `icon-512.png` decode to 192 by 192 and 512 by 512. **Validates: 14.4**
- **Plugin**: `renderStoriesModule([])` is `export default [];`; a bad `TICKERTAPE_COMMIT` stops the build with the deploy spec's message; the built `index.html` has no `%BUILD_VERSION%` and has a `data-build-version` element; `dist/sw.js` and `dist/manifest.webmanifest` exist; the manifest's `scope` equals `appBase("stories")`. **Validates: 13.1, 13.2, 14.2, 14.3**
- **Source scans**: `Math.random` appears only in `main.ts`; `localStorage` appears only in `settings.ts` (as a type name) and `main.ts`; the string `/tickertape/` appears nowhere in `apps/stories/src`, `vite` or `scripts`; no `.vue` file exists. **Validates: 1.3, 1.7, 5.6, 11.6**

## Browser tests

One file, `test/browser/dispenser.browser.test.ts`, with `// Feature: story-dispenser` and the requirement numbers in each test name. A shared setup builds a Local_Build into a temporary folder with `build(storiesConfig({ env: {}, outDir }))`, starts `preview` from Vite's JavaScript API on `127.0.0.1` with `strictPort: false` and `port: 0`, and launches Chromium with `playwright`. The base is `/tickertape/stories/`, taken from `appBase("stories")`, so the address is never typed in the test.

If `chromium.launch()` throws because the browser file is missing, the setup throws an `Error` whose message is `Chromium is not installed. Run: pnpm exec playwright install chromium-headless-shell`, so the failure says what to do. Every context routes `**/*` and aborts any request whose host is not `127.0.0.1`, and records it. An `afterEach` fails the test when the list is not empty.

| Test | What it does and finds |
| --- | --- |
| Print one story | Open the page. Click `Print a 5 minute story` once. Wait for the status `Your story is ready to read.` Find, inside `[data-testid=receipt]`, a `canvas` with at least one black pixel (read with `getImageData`), and a text copy (the `[role=region]` element inside it) that holds the story's title. **Requirements 17.1, 2.2** |
| The Offer | Click `Print a 1 minute story` with the switch on. Find the title `There is no dark tale that short.` (the test builds a library with no dark tale on shelf 1) and two buttons. Click the second. Find a canvas with a black pixel. **4.1 to 4.5** |
| Skip the feed | `page.clock.install()`. Click `Print a 5 minute story`. Find the status not done. Click the paper. Find the status done and the canvas whole, with no `clock.runFor`. **9.2** |
| Reduced motion | `emulateMedia({ reducedMotion: "reduce" })`. Click a button. Find the status done within 1 second, with a canvas, and the scroll position at the top of the receipt without smooth scrolling. **9.3, 8.3** |
| Reading first | At 390 by 844. Print a 5 minute story. After the feed, find the receipt's top in view on the page (`getBoundingClientRect().top` from 0 to the gap), `window.scrollY` above 0 when the receipt is taller than the screen, and the Dock's bounding box inside the screen. Find that the computed `overflow-y` of the Machine and the Paper_Area is `visible` and that their `scrollHeight` equals their `clientHeight`. Scroll the page to its end and find the last row of the receipt above the Dock. **7.2, 7.3, 7.8, 8.2** |
| Laptop | At 1440 by 900. Find the Machine's left and right margins equal within 2 pixels, its width 704 pixels (44 rem) or less, the Dock the same width and left edge as the Machine, and the page's background dark at its far left and far right. **10.1 to 10.3** |
| No repeats | Switch the Dark_Switch off. Click `Print a 3 minute story` twice, reading the story title from the text copy each time. When the shelf holds two or more stories, the titles differ. When it holds fewer, the test states that and asserts only that both prints give a receipt. **5.3, 5.4** |
| Reload | Switch the Dark_Switch off, print, reload. The switch is still off. Print on the same shelf again and find a story that is not the one printed before reload, when the shelf holds two or more. **3.5, 5.8** |
| Offline | After one load, wait for `navigator.serviceWorker.ready`. Set the context offline. Reload. Click a button. Find a receipt. **14.5** |
| Version and way home | Find `[data-build-version]` with the text of the form `Build <word>, <day> <month> <year>`, and a link `Back to Tickertape` whose `href` is `siteLink()`. **13.1, 13.3** |
| Keys | Print a story, open `Printer settings` and change the paper with `PaperPicker`. List every `localStorage` key with `Object.keys(localStorage)`. Find `stories.settings`, `stories.seen` and `stories:device`, and that every key starts with `stories`. **11.3** |

The tests share one browser and use a fresh context for each, so storage never leaks between them. Each test has a 60 second timeout and the setup has 180 seconds, because it runs a Vite build.

## Error handling

- **No story, and nothing else wrong.** An Offer, never a blank screen. The reason and the steps are in the Offer's own words.
- **The Receipt cannot be built.** `buildReceipt` returns a failure. The page shows `FailureNotice` with `The story could not be laid out.` and the steps `1. Tap the button again.` `2. If it fails again, tap a different shelf.` No raw error text is shown.
- **The job fails (printer unplugged, in use).** The `ErrorNotice` Control shows its text. The screen printer keeps what it drew. A queued tap still prints.
- **Storage is full, blocked or private.** The app keeps its state in memory and says nothing.
- **A worker cannot be registered.** The app works online with no message.
- **A bad commit variable at build time.** The build stops with the deploy spec's message, and no `dist/` is produced.

## Assumptions and open points

- **The Clock.** The kit gives no clock (`@tickertape/web/dom` exports none on `feature/browser-printing`). The app passes its own `timerClock` from `src/clock.ts`, which waits with `setTimeout`, so the `Skip the feed` test can hold the feed with Playwright's clock and a unit test can pass a fake clock. A unit test with fake timers checks that `timerClock.sleep(ms)` resolves after `ms` and not before.
- **The hook's shape.** The exact way `usePrinting` takes a document, and the names of the values and functions it returns, are in `kit/web/src/vue/` once browser-printing is built. This design uses the names of the browser-printing design (`print`, `tearOff`, `finishFeed`, `connect`, `connectAny`, `setPaper`, the `JobState`). The task that writes `app.ts` reads the real file and follows it. On `feature/browser-printing`, `UsePrintingOptions` takes `document`, `surface()` and `clock` as required fields and the document is fixed when the hook is made, so the root component must make each tap print the new Receipt (a new hook state or a getter, whichever the file allows).
- **Reading order of the cap.** The drop cap is a table row with the letter in one column and the rest in the next. Reading_Text sorts by `y`, then `x`. If the letter and the first line of the rest do not share a `y`, the sort could put the letter after the first line. The test helper in `test/helpers/reading-text.ts` is the same rule as the component-library's. If Property 13 fails only for that reason, the builder reports it with the numbers. It does not weaken the property.
- **The stories.** `@tickertape/story-library` must be built, with the 18 records, before this stage. If `loadStories({ release: false })` returns no stories, the browser tests that need a receipt cannot pass, and the builder stops and says so.
- **Key names.** This spec expects the device key to be `stories:device`, which the orchestrator sets in the kit after the browser-printing build merges. The orchestrator builds this app only after that change is on master, so the `Keys` test can pass. If the key is not `stories:device` when task 1.2 runs, the builder stops and reports. The builder does not change the kit. The dispenser never calls `clearOwnData`.
- **Dark tales on Wednesday.** The Offer is correct for any number of dark tales. If Tony rejects every dark tale of a shelf, no code changes, and the Offer appears for that shelf.
- **The skin.** The Receipt uses the everyday skin. Using the Halloween skin for ghost stories is a one-line change in `receipt/index.ts` and a golden update. It is not made here, because a bold body hurts reading.
- **The first paragraph.** A first paragraph over 600 characters is split after the cap block (Research 8). A larger limit in the `dropCap` piece would remove the split.
- **Not tested.** The real printer, real USB and the look on a real phone. The first real print (stage 7) and Tony's eyes cover them. Colours and layout are tested by numbers (contrast, centring, fixed Dock), not by judgement of beauty.
